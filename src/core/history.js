/**
 * The ← / → timeline history.
 *
 * This is the piece most easily got wrong, so it is worth being precise about
 * the model. The history is *not* a log of every seek. It is a browser-style
 * back/forward pair of stacks over the positions the user was *actually
 * watching from*, and only a Kolveen navigation pushes onto it.
 *
 * Consider the case from the specification. The user is watching at 3:21:01 and
 * clicks a bookmark at 2:21:08:
 *
 *   recordDeparture(3:21:01)      back = [3:21:01]   forward = []
 *
 * The jump itself creates no entry — what got recorded is the position they
 * *left*. They then watch ten seconds, to 2:21:18. Pressing ←:
 *
 *   goBack(live = 2:21:18)        back = []          forward = [2:21:18]  → 3:21:01
 *
 * Note that the live position, not the bookmark, is what went onto the forward
 * stack. So pressing → afterwards returns them to 2:21:18 rather than 2:21:08:
 *
 *   goForward(live = 3:21:01)     back = [3:21:01]   forward = []         → 2:21:18
 *
 * That is exactly the required behaviour, and it falls out of the model rather
 * than needing special cases. Ordinary playback skips — the keyboard arrows,
 * YouTube's 10-second taps, dragging the scrubber — never call into this class
 * at all, so they move the live position without disturbing the history.
 *
 * The history is deliberately temporary: it lives for as long as the user is on
 * the video and is not persisted.
 */

import { roundTo } from './time.js';

/** Plenty for a session, and bounded so a long session cannot grow forever. */
const MAX_DEPTH = 50;

export class TimelineHistory {
  constructor() {
    this.back = [];
    this.forward = [];
  }

  /**
   * Record the position the user is leaving, immediately before a Kolveen
   * navigation (bookmark, search result, jump, last watched).
   *
   * Like a browser following a link, this clears the forward stack.
   */
  recordDeparture(position) {
    const value = roundTo(Math.max(0, Number(position) || 0));
    // Guard against double-recording the same instant (e.g. a click handler
    // that fires twice), which would need two ← presses to undo one jump.
    if (this.back.at(-1) !== undefined && Math.abs(this.back.at(-1) - value) < 0.01) {
      this.forward.length = 0;
      return;
    }
    this.back.push(value);
    if (this.back.length > MAX_DEPTH) this.back.shift();
    this.forward.length = 0;
  }

  /**
   * Step back. `livePosition` is where the video is right now — it becomes the
   * forward destination. Returns the timestamp to seek to, or `null`.
   */
  goBack(livePosition) {
    if (this.back.length === 0) return null;
    this.forward.push(roundTo(Math.max(0, Number(livePosition) || 0)));
    if (this.forward.length > MAX_DEPTH) this.forward.shift();
    return this.back.pop();
  }

  /** Step forward. Mirror image of `goBack`. */
  goForward(livePosition) {
    if (this.forward.length === 0) return null;
    this.back.push(roundTo(Math.max(0, Number(livePosition) || 0)));
    if (this.back.length > MAX_DEPTH) this.back.shift();
    return this.forward.pop();
  }

  get canGoBack() {
    return this.back.length > 0;
  }

  get canGoForward() {
    return this.forward.length > 0;
  }

  clear() {
    this.back.length = 0;
    this.forward.length = 0;
  }
}
