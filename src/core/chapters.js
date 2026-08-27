/**
 * Chapter helpers.
 *
 * YouTube gives chapters as a list of start times. Kolveen needs both ends of
 * each chapter (to decide when one is "completed") and a 1-based number (so a
 * bookmark can say "Chapter 7 — Pointers"), so we normalise once on ingest.
 */

/**
 * Turn raw `{ title, start }` entries into closed ranges with numbers.
 * Entries are sorted and any chapter with no successor ends at the video's end.
 */
export function normaliseChapters(raw, duration) {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const sorted = raw
    .map((c) => ({ title: String(c.title ?? '').trim(), start: Number(c.start) || 0 }))
    .filter((c) => Number.isFinite(c.start))
    .sort((a, b) => a.start - b.start);

  const end = Number.isFinite(duration) && duration > 0 ? duration : sorted.at(-1).start;
  return sorted.map((chapter, i) => ({
    index: i + 1,
    title: chapter.title,
    start: chapter.start,
    end: i + 1 < sorted.length ? sorted[i + 1].start : end,
  }));
}

/** The chapter containing `seconds`, or `null` when the video has no chapters. */
export function chapterAt(chapters, seconds) {
  if (!Array.isArray(chapters) || chapters.length === 0) return null;
  const time = Number(seconds) || 0;
  // Walk backwards: the first chapter whose start we are past is the one.
  for (let i = chapters.length - 1; i >= 0; i -= 1) {
    if (time >= chapters[i].start) return chapters[i];
  }
  return chapters[0];
}

/**
 * How many chapters come after the one containing `seconds`.
 * Returns `null` for videos without chapters so callers can hide the field
 * rather than displaying a misleading zero.
 */
export function remainingChaptersAfter(chapters, seconds) {
  if (!Array.isArray(chapters) || chapters.length === 0) return null;
  const current = chapterAt(chapters, seconds);
  return Math.max(0, chapters.length - current.index);
}

/** "Chapter 7 — Pointers", or `null` when there are no chapters. */
export function chapterLabel(chapter) {
  if (!chapter) return null;
  return chapter.title ? `Chapter ${chapter.index} — ${chapter.title}` : `Chapter ${chapter.index}`;
}
