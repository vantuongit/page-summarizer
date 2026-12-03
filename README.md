# Page Summarizer

A free Chrome extension that summarizes the current page on your device using Chrome’s built-in Summarizer API and Gemini Nano. The extension makes no external network requests and uses no API keys, servers, or analytics. Chrome itself may need internet access for the first model download.

> Built on camera for the **Shipped Tonight** YouTube channel: **ChatGPT (Codex) wrote every line, Claude only reviewed and tested it.**
> Watch the build: https://youtu.be/cUfpOWqtALA

## Build it yourself with AI
- [`docs/01-build-prompt.md`](docs/01-build-prompt.md): the exact prompt given to ChatGPT (Codex).
- [`docs/02-claude-review.md`](docs/02-claude-review.md) and [`docs/03-claude-review.md`](docs/03-claude-review.md): the bug reports Claude sent back.
- [`docs/build-timeline.txt`](docs/build-timeline.txt): the real timeline, minute by minute.

## Before you install: disk space
The Gemini Nano model itself is about **4 GB**. Chrome only starts that download when your drive has **at least 22 GB free**, and removes the model again if free space drops below 10 GB. If the card stays on "Preparing Gemini Nano…", free up space and restart Chrome.

## Install

1. Download this repo (Code → Download ZIP) and unzip it, or `git clone` it.
2. Open `chrome://extensions` in desktop Chrome.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select this folder, which contains `manifest.json`.
5. Open or reload a regular web page. Pin **Page Summarizer** from Chrome’s Extensions menu to keep the toolbar icon visible.

## Use

- Click the toolbar icon, press **Alt+S** (Option+S on Mac), or click **✨ Summarize** in the bottom-right corner.
- Choose **Key points**, **TL;DR**, or **Headline**. The card streams the result when Chrome supports streaming.
- Click **Download model** if prompted. The card shows progress while Chrome prepares Gemini Nano.
- Click **Copy** to copy the result. Click **×** or press **Escape** while focused in the card to close it.
- Choose **Hide button on this site** in the summary card to hide the floating button for the current hostname. Chrome remembers this preference locally. The toolbar icon and **Alt+S** still open the card, where you can choose **Show button on this site**.
- If the shortcut conflicts with another shortcut, change it at `chrome://extensions/shortcuts`.

## Permissions and privacy

Chrome may show “Read and change all your data on all websites” at install because the extension runs a content script on HTTP and HTTPS pages. The script adds the floating button and summary card and reads the current page’s visible text when you request a summary. Page text never leaves your device. Chrome’s built-in model processes it locally, and the extension stores only the per-site button preference.

## Chrome requirements

Use a current desktop version of Chrome on a device eligible for Gemini Nano (see the disk space note above). Chrome controls model availability, hardware requirements, and the first download. If the API is unavailable on the current page, try an HTTPS page. Chrome settings and the Chrome Web Store are restricted and show a separate extension window with an explanation. [Chrome’s Summarizer API documentation](https://developer.chrome.com/docs/ai/summarizer-api)

The extension uses the main content area or falls back to the page body. It prefers an article when it contains at least half of that area’s readable text. It trims long pages to a bounded excerpt and checks Chrome’s input quota when available.
