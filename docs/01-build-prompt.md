Build a Chrome extension (Manifest V3) called "Page Summarizer" that summarizes the current web page for free using Chrome's built-in AI Summarizer API (Gemini Nano, the global `Summarizer` object). No API keys, no servers, no external network requests, no analytics.

Requirements:
- Clicking the toolbar icon opens a floating summary card on top of the current page. Inject it with a content script inside a Shadow DOM so the site's CSS can't break it. Also support the keyboard shortcut Alt+S.
- Also show a small floating "✨ Summarize" button in the bottom-right corner of pages that opens the same card.
- Extract the main readable text of the page (prefer <article> or <main>, otherwise the body), clean it up and trim it to a safe length for the model.
- Three modes the user can switch between: Key points, TL;DR, Headline.
- If the model still needs downloading, show the download progress. Stream the summary as it is generated if possible.
- Copy button and close button. Clean, modern dark design.
- Clear error messages for: built-in AI not available in this browser, pages where extensions can't run (chrome:// etc.), and pages with too little text.
- Vanilla JavaScript, no build step. Include simple icons and a README with install steps (Load unpacked).

Write all files in the current folder.
