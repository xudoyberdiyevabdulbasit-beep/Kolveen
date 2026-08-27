/**
 * Fetching a transcript from YouTube.
 *
 * This is the one genuinely fragile part of Kolveen, because YouTube does not
 * publish a stable captions API. The strategy is therefore layered, and each
 * layer is independently plausible:
 *
 *   1. Ask the page bridge for the caption track list off the live player
 *      object. These `baseUrl`s are freshly signed and are by far the most
 *      likely to work.
 *   2. If that yields nothing, re-fetch the watch page and pull
 *      `ytInitialPlayerResponse` out of the HTML. Slower, but survives cases
 *      where the player object is not ready.
 *   3. Request each candidate track as `fmt=json3` (millisecond timings), and
 *      fall back to the legacy XML if json3 is refused.
 *
 * If every layer fails we do *not* pretend success: the workspace records an
 * error state and offers "Redownload transcript", exactly as specified.
 */

import { requestVideoData } from './bridge.js';
import { parseJson3, parseTimedTextXml, saveTranscript, saveTranscriptError } from '../core/transcript.js';

/**
 * Order caption tracks by how useful they are likely to be.
 *
 * Human-written captions beat auto-generated ones (better punctuation, so
 * Perfect Search is more useful), and the user interface language beats other
 * languages. Everything else is kept as a last resort — a transcript in the
 * wrong language is still better than no transcript.
 */
export function rankTracks(tracks, preferredLanguages = []) {
  const prefs = [...preferredLanguages, (navigator.language || 'en').slice(0, 2), 'en']
    .filter(Boolean)
    .map((l) => l.slice(0, 2).toLowerCase());

  return tracks
    .filter((t) => t?.baseUrl)
    .map((track) => {
      const lang = (track.languageCode || '').slice(0, 2).toLowerCase();
      const langRank = prefs.indexOf(lang);
      return {
        track,
        manual: track.kind !== 'asr' ? 0 : 1,
        langRank: langRank === -1 ? prefs.length : langRank,
      };
    })
    .sort((a, b) => a.langRank - b.langRank || a.manual - b.manual)
    .map((entry) => entry.track);
}

function withFormat(baseUrl, fmt) {
  const url = new URL(baseUrl, 'https://www.youtube.com');
  if (fmt) url.searchParams.set('fmt', fmt);
  else url.searchParams.delete('fmt');
  return url.toString();
}

async function fetchCues(track) {
  // json3 first: it carries millisecond timings, which is what Kolveen's
  // decimal precision is built on.
  for (const fmt of ['json3', null]) {
    try {
      const response = await fetch(withFormat(track.baseUrl, fmt), { credentials: 'include' });
      if (!response.ok) continue;
      const body = await response.text();
      if (!body.trim()) continue;
      const cues = fmt === 'json3' ? parseJson3(body) : parseTimedTextXml(body);
      if (cues.length > 0) return cues;
    } catch {
      // Try the next format.
    }
  }
  return null;
}

/** Layer 2: recover the caption track list from the watch page HTML. */
async function tracksFromWatchPage(videoId) {
  const response = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`, {
    credentials: 'include',
  });
  if (!response.ok) return [];
  const html = await response.text();
  const match = /ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var|const|let|<\/script>)/s.exec(html)
    ?? /ytInitialPlayerResponse\s*=\s*(\{.+?\});/s.exec(html);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]);
    return parsed?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  } catch {
    return [];
  }
}

/**
 * Obtain and store the transcript for a video.
 * Always resolves; the returned record's `status` says whether it worked.
 */
export async function downloadTranscript(videoId, { tracks = null } = {}) {
  try {
    let candidates = tracks;
    if (!candidates || candidates.length === 0) {
      const data = await requestVideoData().catch(() => null);
      candidates = data?.captionTracks ?? [];
    }
    if (candidates.length === 0) {
      candidates = await tracksFromWatchPage(videoId).catch(() => []);
    }
    if (candidates.length === 0) {
      return saveTranscriptError(videoId, 'This video has no captions available.');
    }

    for (const track of rankTracks(candidates)) {
      const cues = await fetchCues(track);
      if (cues) {
        return saveTranscript(videoId, {
          cues,
          lang: track.languageCode ?? null,
          source: track.kind === 'asr' ? 'auto-generated' : 'captions',
        });
      }
    }
    return saveTranscriptError(videoId, 'YouTube refused the caption download. Try Redownload transcript.');
  } catch (error) {
    return saveTranscriptError(videoId, error?.message ?? 'Transcript download failed.');
  }
}
