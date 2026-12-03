Code review of Page Summarizer (round 1) by Claude. Please fix these issues in the current folder. Keep everything else as it is.

1. BUG (confirmed by an automated test): `pageText()` picks the first selector that yields ≥120 characters. On a page whose `<main>` holds a long guide plus reader comments wrapped in `<article>` tags, it summarized the longest *comment* ("Great tips! I tried this last year…") instead of the guide. Choose the candidate with the most readable text across article/main/body, and only prefer an `<article>` when it contains most of the page's main text (for example ≥50% of the `<main>`/body text).

2. Output language is never set. `Summarizer.availability()` and `Summarizer.create()` are called without `expectedInputLanguages` / `outputLanguage`, so Chrome logs a warning and results on non-English pages are unreliable. Pass the page language (`document.documentElement.lang`) when Chrome supports it (en, es, ja) and fall back to "en".

3. The "✨ Summarize" button appears on every website with no way to turn it off, and it can cover site widgets in the bottom-right corner (chat bubbles, cookie banners). Add a small way to hide the button on the current site, remembered with `chrome.storage.local` (add the "storage" permission). Toolbar icon and Alt+S must keep working on hidden sites.

4. Because of the always-on content script, Chrome will show "Read and change all your data on all websites" at install. Explain in the README why that permission is needed and that page text never leaves the device.

After the fixes, re-run your own checks and summarize what changed.
