/**
 * Content-script side of the page bridge.
 *
 * Injects `page-bridge.js` into the page world once, then exposes a
 * promise-based request. Every answer is matched by request id, so overlapping
 * requests during a fast sequence of SPA navigations cannot cross wires.
 *
 * There is a handshake to get right here. Appending a `<script src>` does not
 * execute it synchronously, so a request posted immediately after injection
 * arrives before the bridge has registered its listener — and `postMessage` is
 * fire-and-forget, so that request is simply lost. Rather than rely on timing,
 * we wait for the bridge's own `BRIDGE_READY` announcement (or the script's
 * `load` event, whichever comes first) and then re-post periodically until an
 * answer arrives.
 */

const CS = 'kolveen-cs';
const PAGE = 'kolveen-page';

let injected = false;
let sequence = 0;
let readyPromise = null;
let markReady = null;
const pending = new Map();

function handleMessage(event) {
  if (event.source !== window) return;
  const message = event.data;
  if (!message || message.source !== PAGE) return;

  if (message.type === 'BRIDGE_READY') {
    markReady?.();
    return;
  }
  if (message.type !== 'VIDEO_DATA') return;

  const entry = pending.get(message.requestId);
  if (!entry) return;
  pending.delete(message.requestId);
  clearInterval(entry.retry);
  clearTimeout(entry.timer);
  if (message.error) entry.reject(new Error(message.error));
  else entry.resolve(message.payload);
}

export function injectBridge() {
  if (injected) return readyPromise;
  injected = true;

  readyPromise = new Promise((resolve) => { markReady = resolve; });
  window.addEventListener('message', handleMessage);

  const script = document.createElement('script');
  script.src = chrome.runtime.getURL('page-bridge.js');
  script.async = false;
  script.addEventListener('load', () => {
    markReady?.();
    // The bridge installs its own listener; the tag itself is no longer needed.
    script.remove();
  });
  script.addEventListener('error', () => markReady?.());
  (document.head || document.documentElement).append(script);

  return readyPromise;
}

/**
 * Ask the page for everything it knows about the current video.
 *
 * Rejects on timeout so callers can fall back to reading the DOM rather than
 * hanging. The timeout is short on purpose: nothing about Kolveen's controls
 * should wait on this.
 */
export async function requestVideoData({ timeout = 2500 } = {}) {
  const ready = injectBridge();
  // Do not let a bridge that never loads block us for the whole timeout.
  await Promise.race([ready, new Promise((r) => setTimeout(r, timeout / 2))]);

  const requestId = `k${++sequence}`;
  return new Promise((resolve, reject) => {
    const post = () => window.postMessage({ source: CS, type: 'GET_VIDEO_DATA', requestId }, '*');
    const retry = setInterval(post, 150);
    const timer = setTimeout(() => {
      pending.delete(requestId);
      clearInterval(retry);
      reject(new Error('Kolveen: page bridge did not answer'));
    }, timeout);
    pending.set(requestId, { resolve, reject, timer, retry });
    post();
  });
}
