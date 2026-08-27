/**
 * The transcript store.
 *
 * A transcript is not plain text. It is *text plus timing*: a list of cues,
 * each with a start, an end and the words spoken in between. That is what lets
 * Search say "this phrase occurs at 12:35.80" and lets a bookmark record the
 * subtitle that was on screen at the moment it was taken.
 *
 * Transcripts are only ever fetched when the user actually creates a workspace,
 * and they are only ever stored on the user's own device. The backend never
 * needs a copy, which keeps its storage requirements to metadata alone.
 *
 * This module is deliberately free of network and DOM access so it can be
 * unit-tested; the fetching lives in `content/transcriptFetch.js`.
 */

import { KEYS, local } from './storage.js';

export const STATUS = {
  none: 'none',
  pending: 'pending',
  ready: 'ready',
  error: 'error',
};

/* ── Parsing ────────────────────────────────────────────────────────────── */

const ENTITIES = {
  '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ',
};

export function decodeEntities(text) {
  return String(text)
    .replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)));
}

function cleanText(text) {
  return decodeEntities(text).replace(/\s+/g, ' ').trim();
}

/**
 * Parse YouTube's `fmt=json3` timed-text payload.
 *
 * Each event carries a start in milliseconds, a duration, and a list of
 * segments. Millisecond timing is exactly what Kolveen's decimal timestamps
 * are built on, so this is the preferred format.
 */
export function parseJson3(payload) {
  const data = typeof payload === 'string' ? JSON.parse(payload) : payload;
  const events = data?.events ?? [];
  const cues = [];
  for (const event of events) {
    if (!Array.isArray(event.segs)) continue;
    const text = cleanText(event.segs.map((s) => s.utf8 ?? '').join(''));
    if (!text) continue; // Skip the blank spacer events YouTube emits.
    const start = (event.tStartMs ?? 0) / 1000;
    const duration = (event.dDurationMs ?? 0) / 1000;
    cues.push({ start, end: start + duration, text });
  }
  return mergeAndSort(cues);
}

/**
 * Parse the older `<transcript><text start dur>` XML format, used as a fallback
 * when json3 is unavailable.
 */
export function parseTimedTextXml(xml) {
  const cues = [];
  const pattern = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
  let match;
  while ((match = pattern.exec(xml)) !== null) {
    const attrs = match[1];
    const start = Number.parseFloat(/\bstart="([^"]+)"/.exec(attrs)?.[1] ?? 'NaN');
    const dur = Number.parseFloat(/\bdur="([^"]+)"/.exec(attrs)?.[1] ?? '0');
    const text = cleanText(match[2].replace(/<[^>]+>/g, ''));
    if (!Number.isFinite(start) || !text) continue;
    cues.push({ start, end: start + (Number.isFinite(dur) ? dur : 0) });
    cues.at(-1).text = text;
  }
  return mergeAndSort(cues);
}

/**
 * Sort by start time and repair overlaps.
 *
 * Auto-generated captions frequently overlap (each cue repeats the tail of the
 * previous one while the next words stream in). Kolveen clamps each cue's end
 * to the next cue's start so that "the subtitle at time t" has a single answer.
 */
function mergeAndSort(cues) {
  const sorted = cues.slice().sort((a, b) => a.start - b.start);
  for (let i = 0; i < sorted.length - 1; i += 1) {
    if (sorted[i].end > sorted[i + 1].start) sorted[i].end = sorted[i + 1].start;
    if (sorted[i].end < sorted[i].start) sorted[i].end = sorted[i].start;
  }
  return sorted;
}

/* ── Lookup ─────────────────────────────────────────────────────────────── */

/**
 * The cue on screen at `seconds`.
 *
 * Binary search over start times; if the found cue has already ended (a gap in
 * the captions) we still return it, because "the last thing that was said" is
 * more useful context for a bookmark than nothing at all.
 */
export function cueAt(cues, seconds) {
  if (!Array.isArray(cues) || cues.length === 0) return null;
  const time = Number(seconds) || 0;
  let low = 0;
  let high = cues.length - 1;
  let best = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (cues[mid].start <= time) { best = mid; low = mid + 1; }
    else high = mid - 1;
  }
  return best === -1 ? cues[0] : cues[best];
}

/** The subtitle text at `seconds`, or an empty string. */
export function subtitleAt(cues, seconds) {
  return cueAt(cues, seconds)?.text ?? '';
}

/* ── Persistence ────────────────────────────────────────────────────────── */

export async function loadTranscript(videoId) {
  if (!videoId) return null;
  return (await local.get(KEYS.transcript(videoId), null)) ?? null;
}

export async function saveTranscript(videoId, { cues, lang, source }) {
  const record = {
    videoId,
    status: STATUS.ready,
    lang: lang ?? null,
    source: source ?? null,
    cues,
    cueCount: cues.length,
    fetchedAt: new Date().toISOString(),
    error: null,
  };
  await local.set(KEYS.transcript(videoId), record);
  return record;
}

export async function saveTranscriptError(videoId, message) {
  const record = {
    videoId,
    status: STATUS.error,
    lang: null,
    source: null,
    cues: [],
    cueCount: 0,
    fetchedAt: new Date().toISOString(),
    error: String(message ?? 'Transcript unavailable'),
  };
  await local.set(KEYS.transcript(videoId), record);
  return record;
}

export async function deleteTranscript(videoId) {
  await local.remove(KEYS.transcript(videoId));
}

/**
 * Does this device have the transcript?
 *
 * This is the check behind the "another PC" behaviour: workspace metadata syncs
 * through the account, but the transcript is local, so on a new machine Kolveen
 * finds nothing here and offers to fetch it again from YouTube.
 */
export async function transcriptStatus(videoId) {
  const record = await loadTranscript(videoId);
  if (!record) return STATUS.none;
  return record.status ?? STATUS.none;
}
