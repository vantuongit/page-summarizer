(() => {
  if (globalThis.pageSummarizerMounted) return;
  globalThis.pageSummarizerMounted = true;

  const MAX_LENGTH = 12000;
  const MIN_LENGTH = 120;
  const ignored = "nav, aside, footer, form, button, input, select, textarea, script, style, noscript, template, svg, [hidden], [aria-hidden=true], [role=navigation], [role=banner], [role=contentinfo], [role=complementary]";
  const host = document.createElement("div");
  host.style.setProperty("all", "initial", "important");
  const shadow = host.attachShadow({ mode: "closed" });
  const styles = new CSSStyleSheet();
  styles.replaceSync(`
    :host { direction: ltr !important; }
    * { box-sizing: border-box; }
    [hidden] { display: none !important; }
    button, section { font: 500 14px/1.5 system-ui, sans-serif; }
    button { cursor: pointer; color: inherit; border: 0; border-radius: 9px; }
    button:focus-visible { outline: 2px solid #c4b5fd; outline-offset: 3px; }
    button:disabled { opacity: .45; cursor: default; }
    .launcher, .card { position: fixed; right: 18px; bottom: 18px; z-index: 2147483647; }
    .launcher, .download { background: #c4b5fd; color: #21163a; font-weight: 700; padding: 9px 14px; }
    .launcher { border-radius: 999px; box-shadow: 0 4px 18px #0005; }
    .card {
      width: min(410px, calc(100vw - 36px)); max-height: calc(100vh - 36px);
      display: flex; flex-direction: column; gap: 12px; padding: 16px;
      background: #181824; color: #f5f3ff; color-scheme: dark;
      border: 1px solid #3e3953; border-radius: 17px;
      box-shadow: 0 12px 38px #0007; overflow: auto;
    }
    header, footer, .modes { display: flex; align-items: center; gap: 6px; }
    header { justify-content: space-between; }
    h2 { margin: 0; font-size: 17px; line-height: 1.3; }
    .close, .copy, .modes button { background: #292638; padding: 6px 10px; }
    .close { font-size: 19px; line-height: 1; }
    .modes { flex-wrap: wrap; }
    .modes [aria-pressed=true] { background: #483568; color: #f0e8ff; }
    .status { color: #c5c0d5; font-size: 13px; margin: 0; }
    .output { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    progress { width: 100%; accent-color: #c4b5fd; }
    footer { justify-content: flex-end; }
    .site-toggle { background: transparent; color: #c5c0d5; margin-right: auto; padding: 6px 0; font-size: 12px; }
  `);
  shadow.adoptedStyleSheets = [styles];

  const template = document.createElement("template");
  template.innerHTML = `
    <button class="launcher" type="button" hidden>✨ Summarize</button>
    <section class="card" role="region" aria-labelledby="heading" hidden>
      <header>
        <h2 id="heading" tabindex="-1">Page Summarizer</h2>
        <button class="close" type="button" aria-label="Close summary">×</button>
      </header>
      <div class="modes" role="group" aria-label="Summary mode">
        <button type="button" data-mode="key-points" aria-pressed="true">Key points</button>
        <button type="button" data-mode="tldr" aria-pressed="false">TL;DR</button>
        <button type="button" data-mode="headline" aria-pressed="false">Headline</button>
      </div>
      <p class="status" role="status" hidden></p>
      <progress aria-label="Model download progress" max="1" hidden></progress>
      <p class="status model-wait" hidden>
        Chrome’s on-device model is a one-time download. It can take several minutes depending on your connection.
        Your summary will appear automatically when the model is ready.
        Elapsed time <span>0:00</span>.
      </p>
      <button class="download" type="button" hidden>Download model</button>
      <div class="output"></div>
      <footer>
        <button class="site-toggle" type="button" disabled>Hide button on this site</button>
        <button class="copy" type="button" disabled>Copy</button>
      </footer>
    </section>
  `;
  shadow.append(template.content);
  document.documentElement.append(host);

  const launcher = shadow.querySelector(".launcher");
  const card = shadow.querySelector(".card");
  const heading = shadow.querySelector("h2");
  const status = shadow.querySelector(".status");
  const progress = shadow.querySelector("progress");
  const modelWait = shadow.querySelector(".model-wait");
  const elapsed = modelWait.querySelector("span");
  const download = shadow.querySelector(".download");
  const output = shadow.querySelector(".output");
  const copy = shadow.querySelector(".copy");
  const siteToggle = shadow.querySelector(".site-toggle");
  const siteKey = `hide-launcher:${location.hostname}`;
  let launcherHidden = true;
  let mode = "key-points";
  let request;

  function setStatus(message) {
    status.textContent = message;
    status.hidden = !message;
  }

  function trimText(text, limit) {
    if (text.length <= limit) return text;
    const start = text.slice(0, limit);
    const space = start.lastIndexOf(" ");
    return (space > limit * 0.9 ? start.slice(0, space) : start).replace(/[\uD800-\uDBFF]$/, "");
  }

  function readableText(root) {
    if (!root || root.closest(ignored) || !root.getClientRects().length) {
      return { text: "", length: 0 };
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node === host) return NodeFilter.FILTER_REJECT;
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.matches(ignored) || getComputedStyle(node).display === "none") {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_SKIP;
        }
        const parent = node.parentElement;
        return node.data.trim() && getComputedStyle(parent).visibility === "visible"
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      }
    });

    let text = "";
    let length = 0;
    while (walker.nextNode()) {
      const segment = walker.currentNode.data.replace(/\s+/g, " ").trim();
      if (text.length <= MAX_LENGTH) text += length ? " " + segment : segment;
      length += segment.length + (length ? 1 : 0);
    }
    return { text: trimText(text, MAX_LENGTH), length };
  }

  function longestReadable(root, selector) {
    let best = { element: null, text: "", length: 0 };
    for (const element of root.querySelectorAll(selector)) {
      const candidate = readableText(element);
      if (candidate.length > best.length) best = { element, ...candidate };
    }
    return best;
  }

  function pageText() {
    const body = document.body;
    if (!body) return "";
    const main = longestReadable(body, "main, [role=main]");
    const scope = main.length >= MIN_LENGTH ? main.element : body;
    const content = scope === body ? readableText(body) : main;
    const article = longestReadable(scope, "article");
    return article.length >= MIN_LENGTH && article.length >= content.length / 2
      ? article.text : content.text;
  }

  function languageOptions(language) {
    return { expectedInputLanguages: [language], outputLanguage: language };
  }

  async function fitInput(session, text) {
    if (typeof session.measureInputUsage !== "function" || !Number.isFinite(session.inputQuota)) {
      return text;
    }
    while (text.length >= MIN_LENGTH) {
      const usage = await session.measureInputUsage(text);
      if (usage <= session.inputQuota) return text;
      const ratio = Math.min(0.8, session.inputQuota / usage * 0.9);
      text = trimText(text, Math.floor(text.length * ratio));
    }
    return "";
  }

  async function waitForModel(api, options, signal, canCreate) {
    const attempt = new AbortController();
    const started = performance.now();
    const updateElapsed = () => {
      const seconds = Math.floor((performance.now() - started) / 1000);
      elapsed.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
    };
    setStatus("Preparing Gemini Nano…");
    progress.removeAttribute("value");
    progress.hidden = false;
    modelWait.hidden = false;
    updateElapsed();
    const clock = setInterval(updateElapsed, 1000);
    let pollTimer;
    let cancel;
    let finished = false;
    let createdSession;
    let session;

    try {
      const availability = new Promise((resolve, reject) => {
        cancel = () => reject(signal.reason);
        signal.addEventListener("abort", cancel, { once: true });
        async function poll() {
          try {
            const state = await api.availability(options);
            if (finished || signal.aborted) return;
            if (state === "available") {
              resolve(null);
            } else if (state === "downloadable" || state === "unavailable") {
              reject(new Error("Chrome stopped downloading the model."));
            } else {
              pollTimer = setTimeout(poll, 3000);
            }
          } catch (error) {
            reject(error);
          }
        }
        pollTimer = setTimeout(poll, 3000);
      });
      if (!canCreate) return await availability;

      async function createMonitoredSession() {
        const created = await api.create({
          ...options,
          signal: AbortSignal.any([signal, attempt.signal]),
          monitor(monitor) {
            monitor.addEventListener("downloadprogress", ({ loaded, total }) => {
              if (signal.aborted || finished) return;
              const fraction = Math.min(1, loaded / (total || 1));
              progress.value = fraction;
              setStatus(`Downloading Gemini Nano… ${Math.round(fraction * 100)}%`);
            }, { signal: attempt.signal });
          }
        });
        if (finished || signal.aborted) {
          created.destroy();
          return null;
        }
        createdSession = created;
        return created;
      }
      session = await Promise.race([availability, createMonitoredSession()]);
      return session;
    } finally {
      finished = true;
      clearInterval(clock);
      clearTimeout(pollTimer);
      signal.removeEventListener("abort", cancel);
      if (!session) {
        attempt.abort();
        createdSession?.destroy();
      }
      if (request.signal === signal) {
        progress.hidden = true;
        modelWait.hidden = true;
      }
    }
  }

  async function summarize(downloadOptions) {
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const { signal } = controller;
    const declaredLanguage = document.documentElement.lang.trim().toLowerCase().split("-")[0];
    const language = ["en", "es", "ja"].includes(declaredLanguage) ? declaredLanguage : "en";
    let options = downloadOptions ?? {
      type: mode,
      format: "plain-text",
      length: mode === "key-points" ? "medium" : "short",
      ...languageOptions(language)
    };
    let session;
    let waitingForModel = false;

    progress.hidden = true;
    modelWait.hidden = true;
    download.hidden = true;
    download.onclick = null;
    copy.disabled = true;
    copy.textContent = "Copy";
    output.textContent = "";
    setStatus("Checking Chrome’s on-device model…");

    try {
      let text = pageText();
      if (text.length < MIN_LENGTH) {
        setStatus("This page has too little readable text to summarize.");
        return;
      }
      const api = globalThis.Summarizer;
      if (!api) {
        setStatus("Chrome’s built-in AI Summarizer is unavailable on this page. Try an HTTPS page in an eligible desktop Chrome installation.");
        return;
      }

      let availability = "downloadable";
      if (!downloadOptions) {
        availability = await api.availability(options);
        if (signal.aborted) return;
        if (availability === "unavailable" && options.outputLanguage !== "en") {
          options = { ...options, ...languageOptions("en") };
          availability = await api.availability(options);
        }
        if (signal.aborted) return;
        if (availability === "unavailable") {
          setStatus("Chrome’s built-in AI model is unavailable on this device or in this browser profile.");
          return;
        }
        if (availability === "downloadable" && !navigator.userActivation.isActive) {
          offerDownload(options);
          return;
        }
      }

      if (availability !== "available") {
        waitingForModel = true;
        session = await waitForModel(api, options, signal, Boolean(downloadOptions || navigator.userActivation.isActive));
      }
      if (signal.aborted) return;
      // A ready model can open a fresh session even if the monitored request stalls.
      session ??= await api.create({ ...options, signal });
      if (signal.aborted) return;
      waitingForModel = false;
      setStatus("Summarizing…");
      text = await fitInput(session, text);
      if (signal.aborted) return;
      if (!text) {
        setStatus("The readable text could not fit in Chrome’s summarizer input limit.");
        return;
      }

      if (typeof session.summarizeStreaming === "function") {
        for await (const chunk of session.summarizeStreaming(text, { signal })) {
          if (signal.aborted) return;
          output.append(chunk);
        }
      } else {
        const summary = await session.summarize(text, { signal });
        if (signal.aborted) return;
        output.textContent = summary;
      }
      copy.disabled = !output.textContent.trim();
      setStatus(copy.disabled ? "Chrome returned an empty summary." : "");
    } catch (error) {
      if (signal.aborted) return;
      if (waitingForModel) {
        offerDownload(options, true);
      } else if (error.name === "NotAllowedError" && !downloadOptions) {
        offerDownload(options);
      } else if (error.name === "NotAllowedError" || error.name === "NotSupportedError") {
        setStatus("Chrome’s built-in AI is unavailable for this page or browser profile.");
      } else {
        setStatus("Chrome couldn’t complete the summary. Select a mode to retry.");
      }
    } finally {
      session?.destroy();
    }
  }

  function offerDownload(options, retry = false) {
    setStatus(retry ? "Chrome couldn’t finish downloading Gemini Nano." :
      "Chrome needs to download Gemini Nano before the first summary.");
    download.textContent = retry ? "Retry" : "Download model";
    download.hidden = false;
    download.onclick = () => void summarize(options);
  }

  function open() {
    if (!host.isConnected) document.documentElement.append(host);
    if (!card.hidden) return;
    launcher.hidden = true;
    card.hidden = false;
    heading.focus();
    void summarize();
  }

  function close() {
    request?.abort();
    card.hidden = true;
    launcher.hidden = launcherHidden;
    if (!launcherHidden) launcher.focus();
  }

  function updateLauncher(hidden) {
    launcherHidden = hidden;
    launcher.hidden = hidden || !card.hidden;
    siteToggle.textContent = hidden ? "Show button on this site" : "Hide button on this site";
  }

  let sitePreferenceChanged = false;
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !Object.hasOwn(changes, siteKey)) return;
    sitePreferenceChanged = true;
    updateLauncher(changes[siteKey].newValue === true);
  });
  void chrome.storage.local.get(siteKey).then((values) => {
    if (!sitePreferenceChanged) updateLauncher(values[siteKey] === true);
    siteToggle.disabled = false;
  }).catch(() => {
    if (!sitePreferenceChanged) updateLauncher(false);
  });

  siteToggle.addEventListener("click", async () => {
    siteToggle.disabled = true;
    try {
      await chrome.storage.local.set({ [siteKey]: !launcherHidden });
    } catch {
      setStatus("Couldn’t save the button preference for this site.");
    } finally {
      siteToggle.disabled = false;
    }
  });

  launcher.addEventListener("click", open);
  shadow.querySelector(".close").addEventListener("click", close);
  card.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      close();
    }
  });
  const modes = shadow.querySelectorAll("[data-mode]");
  for (const button of modes) {
    button.addEventListener("click", () => {
      mode = button.dataset.mode;
      for (const option of modes) option.setAttribute("aria-pressed", String(option === button));
      void summarize();
    });
  }
  copy.addEventListener("click", async () => {
    const activeRequest = request;
    const text = output.textContent;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const field = document.createElement("textarea");
        field.value = text;
        card.append(field);
        try {
          field.select();
          if (!document.execCommand("copy")) throw new Error("Copy failed");
        } finally {
          field.remove();
          copy.focus();
        }
      }
      if (request === activeRequest && !activeRequest.signal.aborted) copy.textContent = "Copied";
    } catch {
      if (request === activeRequest && !activeRequest.signal.aborted) {
        setStatus("Couldn’t copy automatically. Select the summary and copy it manually.");
      }
    }
  });

  chrome.runtime.onMessage.addListener((message, sender, respond) => {
    if (message.type === "page-summarizer:open") {
      open();
      respond(true);
    }
  });
})();
