/**
 * Transcript search: the two matching modes, and highlight positions.
 *
 * Kolveen has two search modes and they differ in exactly one respect: how much
 * of the caption's surface detail they are willing to ignore.
 *
 *                        Normal              Perfect (Premium)
 *   case                 ignored             matters
 *   punctuation          ignored             matters
 *   spaces               ignored             matter
 *   parentheses          ignored             matter
 *   partial words        matched             not matched
 *
 * The subtle part is highlighting. Normal search matches against a *normalised*
 * copy of the caption, but the highlight has to be drawn on the original text
 * the user is reading. So normalisation also builds an index map from each
 * normalised character back to its position in the original string, and matches
 * are translated back through that map before they leave this module.
 */

import { chapterAt } from './chapters.js';

export const MODE = { normal: 'normal', perfect: 'perfect' };

/** Characters normal search keeps: letters and digits, in any script. */
const KEEP = /[\p{L}\p{N}]/u;

/**
 * Normalise for forgiving matching, and record where every surviving character
 * came from.
 *
 *   original   "I love (pointers)."
 *   normalised "ilovepointers"
 *   map        [0, 2,3,4,5, 8,9,...]          // index into original
 */
export function normalise(text) {
  const source = String(text ?? '');
  let out = '';
  const map = [];
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    if (!KEEP.test(ch)) continue;
    out += ch.toLowerCase();
    map.push(i);
  }
  return { text: out, map };
}

function isWordChar(ch) {
  return ch !== undefined && KEEP.test(ch);
}

/**
 * All match ranges of `query` inside `text` for the given mode, as
 * `[startIndex, endIndexExclusive]` pairs into the *original* text.
 */
export function findMatches(text, query, mode = MODE.normal) {
  const source = String(text ?? '');
  const ranges = [];

  if (mode === MODE.perfect) {
    const needle = String(query ?? '');
    if (!needle) return ranges;
    let from = 0;
    for (;;) {
      const at = source.indexOf(needle, from);
      if (at === -1) break;
      // Strict mode does not do partial words: both edges must be boundaries.
      const before = at > 0 ? source[at - 1] : undefined;
      const after = at + needle.length < source.length ? source[at + needle.length] : undefined;
      if (!isWordChar(before) && !isWordChar(after)) ranges.push([at, at + needle.length]);
      from = at + 1;
    }
    return ranges;
  }

  const haystack = normalise(source);
  const needle = normalise(query).text;
  if (!needle) return ranges;

  let from = 0;
  for (;;) {
    const at = haystack.text.indexOf(needle, from);
    if (at === -1) break;
    // Translate normalised indices back onto the original string.
    const start = haystack.map[at];
    const end = haystack.map[at + needle.length - 1] + 1;
    ranges.push([start, end]);
    from = at + 1;
  }
  return mergeRanges(ranges);
}

/** Overlapping highlight ranges would render as nested spans; fold them first. */
function mergeRanges(ranges) {
  if (ranges.length < 2) return ranges;
  const sorted = ranges.slice().sort((a, b) => a[0] - b[0]);
  const out = [sorted[0]];
  for (const [start, end] of sorted.slice(1)) {
    const last = out.at(-1);
    if (start <= last[1]) last[1] = Math.max(last[1], end);
    else out.push([start, end]);
  }
  return out;
}

/**
 * Search a transcript.
 *
 * Results are one per matching caption, numbered from 1 in chronological order,
 * so "32" means "the 32nd matching caption in this video". A caption containing
 * the query several times is a single result with several highlight ranges —
 * otherwise a one-letter query would produce a dozen visually identical rows
 * pointing at the same instant of video.
 *
 * `limit` caps how many results are materialised for rendering; `total` always
 * reports the true count so the header can honestly say "1000 results".
 */
export function searchTranscript(cues, query, { mode = MODE.normal, chapters = [], limit = 300 } = {}) {
  const trimmed = String(query ?? '');
  if (!trimmed.trim() || !Array.isArray(cues) || cues.length === 0) {
    return { results: [], total: 0, truncated: false, query: trimmed };
  }

  const results = [];
  let total = 0;
  for (const cue of cues) {
    const ranges = findMatches(cue.text, trimmed, mode);
    if (ranges.length === 0) continue;
    total += 1;
    if (results.length < limit) {
      results.push({
        number: total,
        start: cue.start,
        end: cue.end,
        text: cue.text,
        ranges,
        chapter: chapterAt(chapters, cue.start),
      });
    }
  }

  return { results, total, truncated: total > results.length, query: trimmed };
}

/**
 * Split a caption into `{ text, match }` segments for rendering. Kept here
 * rather than in the view so it can be tested without a DOM.
 */
export function highlightSegments(text, ranges) {
  const source = String(text ?? '');
  if (!ranges?.length) return [{ text: source, match: false }];
  const segments = [];
  let cursor = 0;
  for (const [start, end] of ranges) {
    if (start > cursor) segments.push({ text: source.slice(cursor, start), match: false });
    segments.push({ text: source.slice(start, end), match: true });
    cursor = end;
  }
  if (cursor < source.length) segments.push({ text: source.slice(cursor), match: false });
  return segments.filter((s) => s.text.length > 0);
}
