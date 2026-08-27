/**
 * Time formatting, parsing and the "smart time" arithmetic that Jump relies on.
 *
 * Kolveen is precise about time on purpose: a bookmark at 01:42:18.37 must come
 * back as 01:42:18.37, not 01:42:18. Every function here therefore works in
 * floating-point seconds and only rounds at the moment of display.
 */

/** Number of decimal places Kolveen shows and stores for a timestamp. */
export const DECIMALS = 2;

const SECOND = 1;
const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const UNIT_SECONDS = { d: DAY, h: HOUR, m: MINUTE, s: SECOND };

/** The unit order Kolveen always displays left-to-right. */
export const UNIT_ORDER = ['d', 'h', 'm', 's'];

/**
 * Round to a fixed number of decimals without the float drift that
 * `Number(x.toFixed(n))` alone can introduce for large values.
 */
export function roundTo(seconds, decimals = DECIMALS) {
  const factor = 10 ** decimals;
  return Math.round(seconds * factor) / factor;
}

/**
 * Format seconds as a timestamp.
 *
 * Hours are only shown when the value (or `minUnit`) needs them, matching how
 * YouTube itself renders time. Decimals are dropped when `decimals` is 0.
 */
export function formatTime(seconds, { decimals = 0, showHours = 'auto' } = {}) {
  if (!Number.isFinite(seconds)) return '--:--';
  const negative = seconds < 0;
  let total = Math.abs(seconds);

  // Round first, so 59.999 -> 1:00 rather than 0:59 with a stray .99.
  total = roundTo(total, decimals);

  const days = Math.floor(total / DAY);
  const hours = Math.floor((total % DAY) / HOUR);
  const minutes = Math.floor((total % HOUR) / MINUTE);
  const wholeSeconds = Math.floor(total % MINUTE);
  const fraction = total - Math.floor(total);

  const parts = [];
  const needHours = showHours === true || (showHours === 'auto' && (days > 0 || hours > 0));
  if (days > 0) parts.push(String(days), String(hours).padStart(2, '0'));
  else if (needHours) parts.push(String(hours));
  parts.push(String(minutes).padStart(needHours || days > 0 ? 2 : 1, '0'));
  parts.push(String(wholeSeconds).padStart(2, '0'));

  let out = parts.join(':');
  if (decimals > 0) {
    out += '.' + String(Math.round(fraction * 10 ** decimals)).padStart(decimals, '0');
  }
  return (negative ? '-' : '') + out;
}

/** Convenience: the precise form Kolveen uses for bookmarks and search results. */
export function formatExact(seconds) {
  return formatTime(seconds, { decimals: DECIMALS });
}

/** Convenience: the coarse form used for durations and progress readouts. */
export function formatCoarse(seconds) {
  return formatTime(seconds, { decimals: 0 });
}

/**
 * Parse a `d:h:m:s` style string into seconds. Accepts 1-4 colon-separated
 * groups and a decimal fraction on the last one. Returns `null` if unparseable.
 */
export function parseTime(text) {
  if (typeof text !== 'string') return null;
  const trimmed = text.trim();
  if (!trimmed) return null;
  const groups = trimmed.split(':');
  if (groups.length > 4) return null;

  // Rightmost group is seconds, then minutes, hours, days.
  const multipliers = [SECOND, MINUTE, HOUR, DAY];
  let total = 0;
  for (let i = 0; i < groups.length; i += 1) {
    const raw = groups[groups.length - 1 - i].trim();
    if (!/^\d*\.?\d+$|^\d+\.?\d*$/.test(raw)) return null;
    total += Number.parseFloat(raw) * multipliers[i];
  }
  return Number.isFinite(total) ? total : null;
}

/**
 * Which time inputs Jump should show for a video of the given duration.
 *
 *   < 1 minute            -> [s]
 *   < 1 hour              -> [m, s]
 *   < 1 day               -> [h, m, s]
 *   >= 1 day              -> [d, h, m, s]
 */
export function unitsForDuration(durationSeconds) {
  const d = Number.isFinite(durationSeconds) ? durationSeconds : 0;
  if (d >= DAY) return ['d', 'h', 'm', 's'];
  if (d >= HOUR) return ['h', 'm', 's'];
  if (d >= MINUTE) return ['m', 's'];
  return ['s'];
}

/**
 * The "smart time" conversion behind Jump.
 *
 * Users are not required to stay inside normal clock ranges. Entering
 * `{ h: 3, m: 123, s: 68.3 }` is a legitimate way to say 5h 4m 8.3s, and
 * entering `{ m: 100 }` is a legitimate way to say 1h 40m. We simply weight
 * each field by its unit and add them up.
 *
 * Blank fields count as zero. Any field that is present but not a number makes
 * the whole entry invalid, so we can tell the user rather than silently
 * jumping somewhere unexpected.
 */
export function smartTimeToSeconds(fields) {
  let total = 0;
  let sawValue = false;
  for (const unit of UNIT_ORDER) {
    const raw = fields?.[unit];
    if (raw === undefined || raw === null || String(raw).trim() === '') continue;
    const value = Number.parseFloat(String(raw).trim());
    if (!Number.isFinite(value) || value < 0) return null;
    total += value * UNIT_SECONDS[unit];
    sawValue = true;
  }
  if (!sawValue) return null;
  return roundTo(total, DECIMALS);
}

/** Split seconds back into whole d/h/m/s components (fraction stays on s). */
export function secondsToUnits(seconds) {
  let remaining = Math.max(0, roundTo(seconds, DECIMALS));
  const d = Math.floor(remaining / DAY);
  remaining -= d * DAY;
  const h = Math.floor(remaining / HOUR);
  remaining -= h * HOUR;
  const m = Math.floor(remaining / MINUTE);
  remaining -= m * MINUTE;
  return { d, h, m, s: roundTo(remaining, DECIMALS) };
}

/** Keep a target time inside the video. Jump must never produce an invalid seek. */
export function clampToVideo(seconds, duration) {
  if (!Number.isFinite(seconds)) return 0;
  const max = Number.isFinite(duration) && duration > 0 ? duration : Infinity;
  return roundTo(Math.min(Math.max(seconds, 0), max), DECIMALS);
}
