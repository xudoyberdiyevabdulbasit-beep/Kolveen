/**
 * Kolveen's entry point on YouTube.
 *
 * The rule is that YouTube should look completely untouched until the user is
 * actually on a video: no button on the home page, no button on a channel page,
 * and — explicitly — nothing on Shorts. So this file does almost nothing except
 * watch the URL and mount or unmount a `Session`.
 *
 * YouTube is a single-page app: navigating from the home page to a video never
 * reloads the document, so a content script that only ran once at load would
 * either miss the video entirely or keep a stale session pointing at the
 * previous one. YouTube emits `yt-navigate-finish` for its own routing, which we
 * listen to, with a URL poll as a safety net for the cases where it does not
 * fire (back/forward through the history, some redirects).
 */

import { Session } from './session.js';
import { findPlayer, findVideo } from './player.js';
import { injectBridge } from './bridge.js';
import { watchVideoId } from '../core/youtubeUrl.js';
import { KEYS, onChange } from '../core/storage.js';
import { primeCache } from '../core/settings.js';

let session = null;
let currentVideoId = null;
let mounting = false;

/**
 * Wait for the player element *and* a video with a known duration.
 * Mounting before the media element is ready would give the workspace a
 * duration of zero, which would in turn give Jump the wrong inputs.
 */
function waitForPlayer({ timeout = 20000 } = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    const attempt = () => {
      const playerEl = findPlayer();
      const videoEl = findVideo(playerEl);
      if (playerEl && videoEl && Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
        resolve({ playerEl, videoEl });
        return;
      }
      if (Date.now() - started > timeout) {
        resolve(playerEl && videoEl ? { playerEl, videoEl } : null);
        return;
      }
      setTimeout(attempt, 250);
    };
    attempt();
  });
}

function unmount() {
  session?.destroy();
  session = null;
  currentVideoId = null;
}

async function sync() {
  const videoId = watchVideoId(window.location.href);

  if (!videoId) {
    unmount();
    return;
  }
  if (videoId === currentVideoId && session) return;
  if (mounting) return;

  mounting = true;
  unmount();
  try {
    const found = await waitForPlayer();
    // The user may have navigated away again while we waited.
    if (!found || watchVideoId(window.location.href) !== videoId) return;

    session = new Session({ videoId, playerEl: found.playerEl });
    currentVideoId = videoId;
    await session.start();
  } catch (error) {
    console.warn('[Kolveen] failed to start on this video:', error);
    unmount();
  } finally {
    mounting = false;
  }
}

function boot() {
  injectBridge();

  document.addEventListener('yt-navigate-finish', () => sync());
  window.addEventListener('popstate', () => sync());

  // Safety net: YouTube's navigation events are not perfectly reliable.
  let lastHref = window.location.href;
  setInterval(() => {
    if (window.location.href === lastHref) return;
    lastHref = window.location.href;
    sync();
  }, 700);

  // Keep the settings cache honest when another tab changes them.
  onChange((changes, area) => {
    if (area !== 'sync' || !changes[KEYS.settings]) return;
    primeCache(changes[KEYS.settings].newValue);
    if (session) {
      session.settings = null;
      import('../core/settings.js').then(async ({ getSettings }) => {
        if (!session) return;
        session.settings = await getSettings({ fresh: true });
        session.applyTheme();
        session.rebuildMenu();
      });
    }
  });

  sync();
}

boot();
