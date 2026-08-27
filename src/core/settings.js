/**
 * Settings: defaults, persistence and change notification.
 *
 * Settings live in `chrome.storage.sync` so a user's configuration follows them
 * to another machine, which is the behaviour Kolveen promises. Everything is
 * merged over `DEFAULT_SETTINGS` on read, so adding a new setting in a later
 * version never leaves an existing user with an `undefined` field.
 */

import { KEYS, sync } from './storage.js';

/**
 * Every function that can live in the Kolveen menu.
 *
 * `fixed: true` marks Settings, which the user may reorder freely but may never
 * drag out of the menu — otherwise they would have no way back into Settings.
 */
export const FUNCTIONS = {
  nav: { id: 'nav', label: '← →', title: 'Back / Forward' },
  search: { id: 'search', label: 'Search', title: 'Search the transcript' },
  jump: { id: 'jump', label: 'Jump', title: 'Jump to a time' },
  bookmarks: { id: 'bookmarks', label: 'Bookmarks', title: 'Saved moments' },
  addBookmark: { id: 'addBookmark', label: 'Add Bookmark', title: 'Save this moment' },
  settings: { id: 'settings', label: 'Settings', title: 'Kolveen settings', fixed: true },
  lastWatched: { id: 'lastWatched', label: 'Last Watched', title: 'Furthest point reached' },
  perfectSearch: { id: 'perfectSearch', label: 'Perfect Search', title: 'Strict search (Premium)', premium: true },
  quickHistory: { id: 'quickHistory', label: 'Quick History', title: 'YouTube watch history (Premium)', premium: true },
  repeatVideo: { id: 'repeatVideo', label: 'Repeat', title: 'Repeat this video (Premium)', premium: true },
};

/** The menu order Kolveen ships with. The K button itself always sits last. */
export const DEFAULT_MENU = ['nav', 'search', 'jump', 'bookmarks', 'addBookmark', 'settings'];

/** Functions that start outside the menu, reachable via Settings → Remaining Functions. */
export const DEFAULT_REMAINING = ['lastWatched', 'perfectSearch', 'quickHistory', 'repeatVideo'];

export const DEFAULT_SETTINGS = {
  functionalities: {
    /** Premium-only strict matching. Off by default; normal search is forgiving. */
    perfectSearch: false,
    /**
     * Which Jump inputs are visible. `null` means "follow the video's duration".
     * A boolean pins that unit on or off regardless of duration.
     */
    jumpUnitOverrides: { d: null, h: null, m: null, s: null },
    /** Create a bookmark at the current time with no popup and no questions. */
    instaBookmark: false,
  },
  behaviour: {
    /** Clicking a bookmark pauses at the exact timestamp. */
    pauseAfterBookmark: true,
    /** Clicking a search result keeps playing. */
    pauseAfterSearch: false,
    /** Jump pauses at the destination. */
    pauseAfterJump: true,
  },
  repeat: {
    enabled: false,
    /** 'infinite' | 'count' */
    mode: 'infinite',
    count: 1,
  },
  appearance: {
    /** 'light' | 'dark' | 'system' */
    theme: 'system',
  },
  displacement: {
    menu: [...DEFAULT_MENU],
    remaining: [...DEFAULT_REMAINING],
  },
};

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Deep merge `stored` over `defaults`, preferring stored scalars and arrays. */
export function mergeSettings(defaults, stored) {
  if (!isPlainObject(stored)) return structuredCloneish(defaults);
  const out = structuredCloneish(defaults);
  for (const [key, value] of Object.entries(stored)) {
    if (!(key in out)) continue;
    if (isPlainObject(out[key]) && isPlainObject(value)) out[key] = mergeSettings(out[key], value);
    else if (value !== undefined) out[key] = Array.isArray(value) ? [...value] : value;
  }
  return out;
}

function structuredCloneish(value) {
  if (Array.isArray(value)) return value.map(structuredCloneish);
  if (isPlainObject(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = structuredCloneish(v);
    return out;
  }
  return value;
}

/**
 * Repair a displacement config so the invariants always hold:
 *   - every known function appears exactly once,
 *   - Settings is always in the menu,
 *   - unknown ids (from a downgrade) are dropped.
 */
export function normaliseDisplacement(displacement) {
  const known = Object.keys(FUNCTIONS);
  const menu = [];
  const remaining = [];
  const seen = new Set();

  for (const id of displacement?.menu ?? []) {
    if (known.includes(id) && !seen.has(id)) { menu.push(id); seen.add(id); }
  }
  for (const id of displacement?.remaining ?? []) {
    if (known.includes(id) && !seen.has(id)) { remaining.push(id); seen.add(id); }
  }
  // Anything we have never seen goes back to its shipped home.
  for (const id of known) {
    if (seen.has(id)) continue;
    (DEFAULT_MENU.includes(id) ? menu : remaining).push(id);
  }
  // Settings can be moved *within* the menu but never out of it.
  const settingsIndex = remaining.indexOf('settings');
  if (settingsIndex !== -1) {
    remaining.splice(settingsIndex, 1);
    if (!menu.includes('settings')) menu.push('settings');
  }
  return { menu, remaining };
}

let cache = null;
const listeners = new Set();

export async function getSettings({ fresh = false } = {}) {
  if (cache && !fresh) return cache;
  const stored = await sync.get(KEYS.settings, null);
  const merged = mergeSettings(DEFAULT_SETTINGS, stored);
  merged.displacement = normaliseDisplacement(merged.displacement);
  cache = merged;
  return cache;
}

/**
 * Apply a partial update. `patch` is deep-merged, so
 * `updateSettings({ appearance: { theme: 'dark' } })` leaves everything else be.
 */
export async function updateSettings(patch) {
  const current = await getSettings();
  const next = mergeSettings(current, patch);
  next.displacement = normaliseDisplacement(next.displacement);
  cache = next;
  await sync.set(KEYS.settings, next);
  for (const listener of listeners) listener(next);
  return next;
}

export function onSettingsChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Called by the storage listener when another tab changes settings. */
export function primeCache(next) {
  cache = next ? normaliseAll(next) : null;
  for (const listener of listeners) listener(cache);
}

function normaliseAll(raw) {
  const merged = mergeSettings(DEFAULT_SETTINGS, raw);
  merged.displacement = normaliseDisplacement(merged.displacement);
  return merged;
}

/** Test seam. */
export function __clearCache() {
  cache = null;
}
