/**
 * Workspaces: Kolveen's saved representation of a video.
 *
 * A workspace is keyed by YouTube video id. It holds the user's *intent* for
 * that video (purpose, category), a cache of the video's identity (title,
 * thumbnail, duration, chapters) so the workspace can be listed without
 * touching YouTube, and the user's progress through it.
 *
 * The `Unspecified` category is a built-in fallback, represented by
 * `categoryId === null`. It has no record in the category list, cannot be
 * deleted, and is never offered when *assigning* a category — only when
 * *browsing* by category.
 */

import { KEYS, local } from './storage.js';
import { roundTo } from './time.js';

export const UNSPECIFIED = { id: null, name: 'Unspecified', builtin: true };

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function readAll() {
  return (await local.get(KEYS.workspaces, null)) ?? {};
}

async function writeAll(map) {
  await local.set(KEYS.workspaces, map);
}

export async function getWorkspace(videoId) {
  if (!videoId) return null;
  const all = await readAll();
  return all[videoId] ?? null;
}

export async function listWorkspaces() {
  const all = await readAll();
  return Object.values(all).sort((a, b) => (b.lastVisit?.at ?? '').localeCompare(a.lastVisit?.at ?? ''));
}

export async function hasWorkspace(videoId) {
  return Boolean(await getWorkspace(videoId));
}

/**
 * Create a workspace. `video` carries whatever the player already knows, so the
 * workspace can be rendered elsewhere (Other Workspaces, the future website)
 * without re-reading the page.
 */
export async function createWorkspace({ videoId, purpose = '', categoryId = null, video = {} }) {
  const all = await readAll();
  const now = new Date().toISOString();
  const workspace = {
    videoId,
    purpose: purpose.trim(),
    categoryId: categoryId ?? null,
    title: video.title ?? '',
    channel: video.channel ?? '',
    thumbnail: video.thumbnail ?? thumbnailFor(videoId),
    duration: video.duration ?? 0,
    chapters: video.chapters ?? [],
    transcript: { status: 'pending', cueCount: 0, lang: null, fetchedAt: null, error: null },
    lastVisit: { at: now, time: 0 },
    lastWatched: 0,
    bookmarkCount: 0,
    createdAt: now,
  };
  all[videoId] = workspace;
  await writeAll(all);
  return workspace;
}

export async function updateWorkspace(videoId, patch) {
  const all = await readAll();
  const existing = all[videoId];
  if (!existing) return null;
  const next = { ...existing, ...patch };
  // Nested fields are patched, not replaced wholesale.
  if (patch.transcript) next.transcript = { ...existing.transcript, ...patch.transcript };
  if (patch.lastVisit) next.lastVisit = { ...existing.lastVisit, ...patch.lastVisit };
  all[videoId] = next;
  await writeAll(all);
  return next;
}

export async function deleteWorkspace(videoId) {
  const all = await readAll();
  delete all[videoId];
  await writeAll(all);
  // The transcript and bookmarks belong to the workspace; they go with it.
  await local.remove(KEYS.transcript(videoId));
  await local.remove(KEYS.bookmarks(videoId));
}

/**
 * Record where the user is now. `lastWatched` is a high-water mark: jumping
 * backwards must not lower the furthest point they have reached.
 */
export async function recordPosition(videoId, seconds) {
  const workspace = await getWorkspace(videoId);
  if (!workspace) return null;
  const time = roundTo(Math.max(0, seconds));
  return updateWorkspace(videoId, {
    lastVisit: { at: new Date().toISOString(), time },
    lastWatched: Math.max(workspace.lastWatched ?? 0, time),
  });
}

export function thumbnailFor(videoId) {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
}

/* ── Categories ─────────────────────────────────────────────────────────── */

export async function listCategories({ includeUnspecified = false } = {}) {
  const stored = (await local.get(KEYS.workspaceCategories, null)) ?? [];
  const categories = stored.slice().sort((a, b) => a.name.localeCompare(b.name));
  return includeUnspecified ? [UNSPECIFIED, ...categories] : categories;
}

export async function addCategory(name) {
  const trimmed = String(name ?? '').trim();
  if (!trimmed) return null;
  const stored = (await local.get(KEYS.workspaceCategories, null)) ?? [];
  const existing = stored.find((c) => c.name.toLowerCase() === trimmed.toLowerCase());
  if (existing) return existing;
  const category = { id: newId('wcat'), name: trimmed, createdAt: new Date().toISOString() };
  stored.push(category);
  await local.set(KEYS.workspaceCategories, stored);
  return category;
}

export async function renameCategory(id, name) {
  const stored = (await local.get(KEYS.workspaceCategories, null)) ?? [];
  const category = stored.find((c) => c.id === id);
  if (!category) return null;
  category.name = String(name).trim() || category.name;
  await local.set(KEYS.workspaceCategories, stored);
  return category;
}

/**
 * Delete a category. Workspaces that used it fall back to `Unspecified` rather
 * than disappearing — the workspace is the user's work, the category is only a
 * label on it.
 */
export async function deleteCategory(id) {
  if (id === null) return; // Unspecified is built in and cannot be deleted.
  const stored = (await local.get(KEYS.workspaceCategories, null)) ?? [];
  await local.set(KEYS.workspaceCategories, stored.filter((c) => c.id !== id));
  const all = await readAll();
  let touched = false;
  for (const workspace of Object.values(all)) {
    if (workspace.categoryId === id) { workspace.categoryId = null; touched = true; }
  }
  if (touched) await writeAll(all);
}

export function categoryName(categories, id) {
  if (id === null || id === undefined) return UNSPECIFIED.name;
  return categories.find((c) => c.id === id)?.name ?? UNSPECIFIED.name;
}

/* ── Derived views ──────────────────────────────────────────────────────── */

/** Viewing progress: completed, remaining, percentage. */
export function progressOf(workspace) {
  const duration = workspace?.duration ?? 0;
  const watched = Math.min(workspace?.lastWatched ?? 0, duration || Infinity);
  const completed = Number.isFinite(watched) ? watched : 0;
  const remaining = duration > 0 ? Math.max(0, duration - completed) : 0;
  const percent = duration > 0 ? Math.min(100, (completed / duration) * 100) : 0;
  return { completed, remaining, percent, duration };
}

/**
 * Chapter progress. A chapter counts as completed once the user's furthest
 * point has passed its end, which is what makes the green/red split meaningful
 * rather than just marking the chapter you happen to be sitting in.
 */
export function chapterProgressOf(workspace) {
  const chapters = workspace?.chapters ?? [];
  const watched = workspace?.lastWatched ?? 0;
  const completed = [];
  const remaining = [];
  for (const chapter of chapters) {
    (watched >= chapter.end ? completed : remaining).push(chapter);
  }
  return { completed, remaining, total: chapters.length };
}
