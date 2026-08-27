/**
 * Recognising a YouTube watch page.
 *
 * Kept separate from the content script's bootstrap so it can be tested without
 * a browser, and because it encodes a product decision rather than plumbing:
 * Kolveen appears on `/watch` and nowhere else. Not the home page, not a channel
 * page, and explicitly not Shorts.
 */

/** The video id of a real watch page, or `null` for anything else. */
export function watchVideoId(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (!/(^|\.)youtube\.com$/.test(parsed.hostname)) return null;
  if (parsed.pathname.startsWith('/shorts/')) return null;
  if (parsed.pathname !== '/watch') return null;
  const id = parsed.searchParams.get('v');
  return id && /^[\w-]{6,20}$/.test(id) ? id : null;
}
