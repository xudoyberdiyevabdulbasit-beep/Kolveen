/**
 * Bookmarks: saved moments inside a workspace.
 *
 * A bookmark stores the exact position in the video (decimals included) plus
 * everything Kolveen can work out about that instant automatically — the
 * chapter, how much video and how many chapters are left, and the subtitle that
 * was on screen — so that the list is readable without replaying anything.
 *
 * Bookmark categories are *per video*. "Syntax errors" is a useful category for
 * a C++ lecture and meaningless for a film trailer, so they are stored
 * alongside the bookmarks rather than globally.
 */

import { KEYS, local } from './storage.js';
import { chapterAt, remainingChaptersAfter } from './chapters.js';
import { subtitleAt } from './transcript.js';
import { roundTo } from './time.js';

export const UNSPECIFIED = { id: null, name: 'Unspecified', builtin: true };

function emptyRecord(videoId) {
  return { videoId, categories: [], items: [], seq: 0 };
}

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function read(videoId) {
  return (await local.get(KEYS.bookmarks(videoId), null)) ?? emptyRecord(videoId);
}

async function write(videoId, record) {
  await local.set(KEYS.bookmarks(videoId), record);
}

export async function listBookmarks(videoId, { categoryId = 'all' } = {}) {
  const record = await read(videoId);
  const items = record.items.slice().sort((a, b) => a.time - b.time);
  if (categoryId === 'all') return items;
  return items.filter((item) => (item.categoryId ?? null) === (categoryId ?? null));
}

export async function countBookmarks(videoId) {
  return (await read(videoId)).items.length;
}

/**
 * Everything Kolveen can derive about a moment, without asking the user.
 * Shared by the Add Bookmark popup (to preview it) and `addBookmark` (to store
 * it), so the preview can never disagree with what gets saved.
 */
export function describeMoment({ time, duration, chapters = [], cues = [] }) {
  const exact = roundTo(Math.max(0, Number(time) || 0));
  const chapter = chapterAt(chapters, exact);
  return {
    time: exact,
    chapterIndex: chapter?.index ?? null,
    chapterName: chapter?.title ?? null,
    remainingTime: Number.isFinite(duration) && duration > 0 ? roundTo(Math.max(0, duration - exact)) : null,
    remainingChapters: remainingChaptersAfter(chapters, exact),
    subtitle: subtitleAt(cues, exact),
  };
}

/**
 * Create a bookmark. An empty name becomes `Bookmark N`, where N counts every
 * bookmark ever made in this workspace — using a monotonic sequence rather than
 * `items.length + 1` so that deleting bookmark 2 does not later produce a
 * second "Bookmark 3".
 */
export async function addBookmark(videoId, { name = '', categoryId = null, note = '', moment }) {
  const record = await read(videoId);
  record.seq = (record.seq ?? 0) + 1;
  const trimmedName = String(name ?? '').trim();
  const bookmark = {
    id: newId('bm'),
    videoId,
    name: trimmedName || `Bookmark ${record.seq}`,
    categoryId: categoryId ?? null,
    note: String(note ?? '').trim(),
    ...moment,
    createdAt: new Date().toISOString(),
  };
  record.items.push(bookmark);
  await write(videoId, record);
  return bookmark;
}

export async function updateBookmark(videoId, id, patch) {
  const record = await read(videoId);
  const bookmark = record.items.find((item) => item.id === id);
  if (!bookmark) return null;
  Object.assign(bookmark, patch);
  await write(videoId, record);
  return bookmark;
}

export async function deleteBookmark(videoId, id) {
  const record = await read(videoId);
  record.items = record.items.filter((item) => item.id !== id);
  await write(videoId, record);
  return record.items.length;
}

/* ── Per-video bookmark categories ──────────────────────────────────────── */

export async function listBookmarkCategories(videoId, { includeUnspecified = false } = {}) {
  const record = await read(videoId);
  const categories = record.categories.slice().sort((a, b) => a.name.localeCompare(b.name));
  return includeUnspecified ? [UNSPECIFIED, ...categories] : categories;
}

export async function addBookmarkCategory(videoId, name) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return null;
  const record = await read(videoId);
  const existing = record.categories.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) return existing;
  const category = { id: newId('bcat'), name: trimmed, createdAt: new Date().toISOString() };
  record.categories.push(category);
  await write(videoId, record);
  return category;
}

/** Deleting a category returns its bookmarks to `Unspecified`. */
export async function deleteBookmarkCategory(videoId, id) {
  if (id === null) return;
  const record = await read(videoId);
  record.categories = record.categories.filter((c) => c.id !== id);
  for (const item of record.items) {
    if (item.categoryId === id) item.categoryId = null;
  }
  await write(videoId, record);
}

export function bookmarkCategoryName(categories, id) {
  if (id === null || id === undefined) return UNSPECIFIED.name;
  return categories.find((c) => c.id === id)?.name ?? UNSPECIFIED.name;
}

/** Remove every bookmark for a video — used when its workspace is deleted. */
export async function deleteAllBookmarks(videoId) {
  await local.remove(KEYS.bookmarks(videoId));
}
