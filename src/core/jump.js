/**
 * Jump: the four direction modes and the arithmetic behind them.
 *
 * The direction button cycles ⬆️ → ➡️ → ⬇️ → ⬅️ → ⬆️, and the same entered
 * time means something different in each mode:
 *
 *   ⬆️  absolute      go to exactly this timestamp
 *   ➡️  forward       current position + this much
 *   ⬇️  from the end  duration − this much
 *   ⬅️  backward      current position − this much
 *
 * Only ➡️ and ⬅️ depend on where the user currently is. ⬇️ in particular is
 * "the point this far before the end", which is independent of the playhead.
 *
 * Every result is clamped into the video, because Jump must never produce an
 * invalid seek: overshooting forward stops at the exact end, overshooting
 * backward stops at 0:00, and an absolute time beyond the video is pulled back
 * to its end.
 */

import { clampToVideo, unitsForDuration, UNIT_ORDER } from './time.js';

export const DIRECTIONS = ['absolute', 'forward', 'fromEnd', 'backward'];

export const DIRECTION_META = {
  absolute: { emoji: '⬆️', label: 'Jump to this exact time' },
  forward: { emoji: '➡️', label: 'Skip forward by this much' },
  fromEnd: { emoji: '⬇️', label: 'This much before the end of the video' },
  backward: { emoji: '⬅️', label: 'Skip backward by this much' },
};

/** ⬆️ → ➡️ → ⬇️ → ⬅️ → ⬆️ */
export function nextDirection(direction) {
  const index = DIRECTIONS.indexOf(direction);
  return DIRECTIONS[(index + 1) % DIRECTIONS.length];
}

/**
 * Resolve a jump to an absolute, in-range timestamp.
 *
 * @param {object} args
 * @param {'absolute'|'forward'|'fromEnd'|'backward'} args.direction
 * @param {number} args.amount   seconds entered by the user (already summed)
 * @param {number} args.current  current playback position
 * @param {number} args.duration video duration
 */
export function resolveJump({ direction, amount, current = 0, duration = 0 }) {
  if (!Number.isFinite(amount) || amount < 0) return null;
  let target;
  switch (direction) {
    case 'forward':
      target = current + amount;
      break;
    case 'backward':
      target = current - amount;
      break;
    case 'fromEnd':
      target = duration - amount;
      break;
    case 'absolute':
    default:
      target = amount;
      break;
  }
  return clampToVideo(target, duration);
}

/**
 * Which unit inputs Jump should show.
 *
 * The video's duration provides the default — a 40-second clip needs only
 * seconds, a ten-hour lecture needs hours — and the user's Functionalities
 * overrides win where they exist. An override of `null` means "keep following
 * the duration".
 */
export function visibleUnits(duration, overrides = {}) {
  const auto = unitsForDuration(duration);
  return UNIT_ORDER.filter((unit) => {
    const override = overrides?.[unit];
    if (override === true) return true;
    if (override === false) return false;
    return auto.includes(unit);
  });
}
