/**
 * The Kolveen host: one shadow root, mounted inside the YouTube player element.
 *
 * Mounting *inside* `#movie_player` rather than on `document.body` is the single
 * decision that makes the K button behave the way the specification asks for.
 * Because it is a descendant of the player:
 *
 *   - it scrolls with the player, with no scroll listener,
 *   - it survives theater mode, which only resizes the player,
 *   - it survives fullscreen, because the browser promotes the player element
 *     itself and its descendants come along — an overlay on `document.body`
 *     would vanish behind the fullscreen layer,
 *   - and it lands inside the same subtree YouTube toggles `ytp-autohide` on.
 *
 * The layer covers the whole player but is `pointer-events: none`, so it never
 * swallows clicks meant for the video. Only Kolveen's own controls opt back in.
 */

import { STYLES } from './styles.js';
import { el } from './dom.js';

/** Player heights below this get scale 1; fullscreen scales up from there. */
const BASE_HEIGHT = 560;
const MAX_SCALE = 1.8;

export class Host {
  constructor(playerEl) {
    this.playerEl = playerEl;
    this.container = el('div.kolveen-host');
    // Belt and braces: the container itself must not intercept anything.
    Object.assign(this.container.style, {
      position: 'absolute',
      inset: '0',
      pointerEvents: 'none',
      zIndex: '60',
    });

    this.shadow = this.container.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = STYLES;
    this.shadow.append(style);

    this.layer = el('div.k-layer');
    this.bar = el('div.k-bar');
    this.panels = el('div.k-panels');
    this.layer.append(this.bar, this.panels);
    this.shadow.append(this.layer);

    // The player is positioned by YouTube already, but be explicit: an absolute
    // child needs a positioned ancestor.
    if (getComputedStyle(playerEl).position === 'static') playerEl.style.position = 'relative';
    playerEl.append(this.container);

    this.#watchTheme();
    this.#watchScale();
  }

  setTheme(preference) {
    this.themePreference = preference ?? 'system';
    this.#applyTheme();
  }

  #applyTheme() {
    const preference = this.themePreference ?? 'system';
    const resolved = preference === 'system'
      ? (this.mediaQuery?.matches ? 'dark' : 'light')
      : preference;
    this.layer.dataset.theme = resolved;
  }

  #watchTheme() {
    this.mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)') ?? null;
    this.themePreference = 'system';
    this.#applyTheme();
    this.mediaQuery?.addEventListener?.('change', () => this.#applyTheme());
  }

  /**
   * Keep Kolveen's controls proportional to the player.
   *
   * A 30px button is right on a 640×360 player and comically small filling a
   * 4K screen, so one scale variable is derived from the player's height and
   * every size in the stylesheet multiplies by it.
   */
  #watchScale() {
    const update = () => {
      const height = this.playerEl.clientHeight || BASE_HEIGHT;
      const scale = Math.min(MAX_SCALE, Math.max(1, height / BASE_HEIGHT));
      this.layer.style.setProperty('--k-scale', scale.toFixed(3));
    };
    update();
    this.resizeObserver = new ResizeObserver(update);
    this.resizeObserver.observe(this.playerEl);
  }

  /** Show or hide the whole bar, in lockstep with YouTube's own controls. */
  setBarVisible(visible) {
    this.bar.classList.toggle('is-visible', Boolean(visible));
  }

  destroy() {
    this.resizeObserver?.disconnect();
    this.container.remove();
  }
}
