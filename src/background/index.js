/**
 * Background service worker.
 *
 * Kolveen is almost entirely a content script; the worker exists for the few
 * things a content script cannot do. Right now that is opening a new tab —
 * `window.open` from a content script is subject to popup blocking, whereas
 * `chrome.tabs.create` is not.
 */

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'KOLVEEN_OPEN_TAB' && typeof message.url === 'string') {
    // Only ever open URLs Kolveen itself chose, never arbitrary page input.
    const allowed = ['https://myactivity.google.com/', 'https://www.youtube.com/'];
    if (allowed.some((prefix) => message.url.startsWith(prefix))) {
      chrome.tabs.create({ url: message.url });
      sendResponse({ ok: true });
      return true;
    }
    sendResponse({ ok: false, reason: 'blocked' });
    return true;
  }
  return false;
});

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'install') {
    console.info('[Kolveen] installed. Open any YouTube video and press the K button.');
  }
});
