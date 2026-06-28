chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'AUTO_EXPORT_DONE') {
    chrome.action.setBadgeText({ tabId: sender.tab?.id, text: 'OK' });
    chrome.action.setBadgeBackgroundColor({ tabId: sender.tab?.id, color: '#16a34a' });
    return false;
  }

  if (message?.type === 'AUTO_EXPORT_FAILED') {
    chrome.action.setBadgeText({ tabId: sender.tab?.id, text: '!' });
    chrome.action.setBadgeBackgroundColor({ tabId: sender.tab?.id, color: '#dc2626' });
    return false;
  }

  return false;
});
