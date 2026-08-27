/**
 * The player adapter.
 *
 * Everything Kolveen does to a video goes through here: reading the position,
 * seeking precisely, pausing, and — importantly — knowing when YouTube's own
 * controls are visible.
 *
 * That last point is what makes the K button feel native. YouTube toggles the
 * class `ytp-autohide` on the player element whenever it hides its controls, so
 * rather than reimplementing mouse-idle timers (and inevitably disagreeing with
 * YouTube about when the controls should be up), Kolveen simply mirrors that
 * class. The K button then appears and disappears in lockstep with the play
 * button and the volume slider, including when the user clicks away from the
 * player and YouTube hides everything.
 */

const PLAYER_SELECTORS = ['#movie_player', '.html5-video-player'];

export function findPlayer() {
  for (const selector of PLAYER_SELECTORS) {
    const el = document.querySelector(selector);
    if (el) return el;
  }
  return null;
}

export function findVideo(playerEl = findPlayer()) {
  return playerEl?.querySelector('video.html5-main-video') ?? playerEl?.querySelector('video') ?? null;
}

/**
 * Are YouTube's controls currently on screen?
 *
 * `ytp-autohide` means "controls hidden". `ytp-hide-controls` is set when
 * controls are suppressed entirely (some embeds), in which case Kolveen hides
 * too rather than floating alone over the video.
 */
export function controlsVisible(playerEl) {
  if (!playerEl) return false;
  const classes = playerEl.classList;
  if (classes.contains('ytp-hide-controls')) return false;
  return !classes.contains('ytp-autohide');
}

export class PlayerAdapter {
  constructor(playerEl) {
    this.playerEl = playerEl;
    this.videoEl = findVideo(playerEl);
    this.listeners = { controls: new Set(), time: new Set(), ended: new Set() };
    this.repeat = { enabled: false, mode: 'infinite', count: 1, done: 0 };
    this.disposers = [];
    this.#observeControls();
    this.#observeTime();
  }

  /* ── State ─────────────────────────────────────────────────────────────── */

  get currentTime() {
    return Number(this.videoEl?.currentTime) || 0;
  }

  get duration() {
    const d = Number(this.videoEl?.duration);
    return Number.isFinite(d) && d > 0 ? d : 0;
  }

  get paused() {
    return Boolean(this.videoEl?.paused);
  }

  get controlsVisible() {
    return controlsVisible(this.playerEl);
  }

  /* ── Actions ───────────────────────────────────────────────────────────── */

  /**
   * Seek to an exact time. `currentTime` is a float, so the decimal precision
   * a bookmark stores survives the round trip — YouTube's own UI rounds to the
   * second, but the underlying media element does not.
   */
  seek(seconds, { pause = false } = {}) {
    if (!this.videoEl) return;
    const target = Math.max(0, Math.min(seconds, this.duration || seconds));
    this.videoEl.currentTime = target;
    if (pause) this.videoEl.pause();
    else if (this.videoEl.paused) this.videoEl.play?.().catch(() => {});
  }

  pause() {
    this.videoEl?.pause();
  }

  play() {
    this.videoEl?.play?.().catch(() => {});
  }

  /* ── Repeat ────────────────────────────────────────────────────────────── */

  /**
   * Configure repeat. Infinite looping uses the media element's own `loop`,
   * which is seamless; a finite count needs the `ended` event because `loop`
   * cannot be told to stop after N passes.
   */
  setRepeat({ enabled, mode, count }) {
    this.repeat = { enabled: Boolean(enabled), mode: mode ?? 'infinite', count: Number(count) || 1, done: 0 };
    if (!this.videoEl) return;
    this.videoEl.loop = this.repeat.enabled && this.repeat.mode === 'infinite';
  }

  /* ── Observation ───────────────────────────────────────────────────────── */

  onControlsChange(handler) {
    this.listeners.controls.add(handler);
    return () => this.listeners.controls.delete(handler);
  }

  onTimeUpdate(handler) {
    this.listeners.time.add(handler);
    return () => this.listeners.time.delete(handler);
  }

  #observeControls() {
    let last = this.controlsVisible;
    const emit = () => {
      const next = this.controlsVisible;
      if (next === last) return;
      last = next;
      for (const handler of this.listeners.controls) handler(next);
    };

    const observer = new MutationObserver(emit);
    observer.observe(this.playerEl, { attributes: true, attributeFilter: ['class'] });
    this.disposers.push(() => observer.disconnect());

    // Fullscreen and size changes do not alter the autohide class but do change
    // the geometry our overlay depends on, so re-emit to trigger a reposition.
    const onResize = () => {
      for (const handler of this.listeners.controls) handler(this.controlsVisible);
    };
    document.addEventListener('fullscreenchange', onResize);
    window.addEventListener('resize', onResize);
    this.disposers.push(() => {
      document.removeEventListener('fullscreenchange', onResize);
      window.removeEventListener('resize', onResize);
    });
  }

  #observeTime() {
    if (!this.videoEl) return;
    const onTime = () => {
      for (const handler of this.listeners.time) handler(this.currentTime);
    };
    const onEnded = () => {
      if (!this.repeat.enabled || this.repeat.mode !== 'count') return;
      if (this.repeat.done >= this.repeat.count) return;
      this.repeat.done += 1;
      this.seek(0);
      this.play();
    };
    this.videoEl.addEventListener('timeupdate', onTime);
    this.videoEl.addEventListener('ended', onEnded);
    this.disposers.push(() => {
      this.videoEl.removeEventListener('timeupdate', onTime);
      this.videoEl.removeEventListener('ended', onEnded);
    });
  }

  destroy() {
    for (const dispose of this.disposers) dispose();
    this.disposers.length = 0;
    for (const set of Object.values(this.listeners)) set.clear();
    if (this.videoEl) this.videoEl.loop = false;
  }
}
