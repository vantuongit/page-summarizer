Code review round 3 by Claude, from a real test in Chrome. Please fix this in the current folder and keep everything else as it is.

BUG (seen in real Chrome, reproduced with a mock): on the first run Chrome reports availability "downloading" but fires no `downloadprogress` events for a long time. The card then sits on "Preparing Gemini Nano…" with no progress and no explanation, so it looks frozen. (When Chrome does fire events, the percentage display works correctly.)

Fix:
1. While waiting for the model, show an indeterminate progress bar until real progress events arrive. Switch to the percentage bar as soon as an event comes in.
2. Explain the wait: this is a one-time download of Chrome's on-device model, it can take several minutes depending on the connection, and the summary will appear automatically when it's ready. Show the elapsed time (for example "1:24").
3. While waiting, poll `Summarizer.availability()` every few seconds. When it becomes "available", continue to the summary automatically. If the download fails or the state goes back to "downloadable", show a Retry button.
4. Closing the card or switching modes must still cancel cleanly (no duplicate timers or pollers).

After the fix, re-run your own checks and summarize what changed.
