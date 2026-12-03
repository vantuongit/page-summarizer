chrome.action.onClicked.addListener(async ({ id: tabId }) => {
  if (tabId === undefined) return;

  const openCard = () => chrome.tabs.sendMessage(
    tabId, { type: "page-summarizer:open" }, { frameId: 0 }
  );

  try {
    await openCard();
  } catch {
    try {
      // Tabs already open at installation may have no content script yet.
      await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
      await openCard();
    } catch {
      await chrome.windows.create({
        url: chrome.runtime.getURL("unavailable.html"),
        type: "popup",
        width: 410,
        height: 250
      });
    }
  }
});
