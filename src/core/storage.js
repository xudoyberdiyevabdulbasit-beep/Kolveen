/**
 * Storage layer.
 *
 * Everything Kolveen persists goes through this module, so that the day we add
 * an account backend we only have to reimplement `readArea` / `writeArea`
 * rather than hunt for `chrome.storage` calls across the UI.
 *
 * Two areas are used deliberately:
 *
 *   local — workspaces, bookmarks and transcripts. Transcripts in particular can
 *           be megabytes for a ten-hour video and must never leave the device.
 *   sync  — settings only. Small, and the thing a user genuinely expects to
 *           follow them to another machine.
 */

const memory = { local: new Map(), sync: new Map() };

function area(name) {
  const chromeStorage = globalThis.chrome?.storage;
  return chromeStorage?.[name] ?? null;
}

async function readArea(name, key) {
  const store = area(name);
  if (!store) return memory[name].get(key);
  const result = await store.get(key);
  return result?.[key];
}

async function writeArea(name, key, value) {
  const store = area(name);
  if (!store) {
    memory[name].set(key, value);
    return;
  }
  await store.set({ [key]: value });
}

async function removeArea(name, key) {
  const store = area(name);
  if (!store) {
    memory[name].delete(key);
    return;
  }
  await store.remove(key);
}

export const local = {
  get: (key, fallback) => readArea('local', key).then((v) => (v === undefined ? fallback : v)),
  set: (key, value) => writeArea('local', key, value),
  remove: (key) => removeArea('local', key),
};

export const sync = {
  get: (key, fallback) => readArea('sync', key).then((v) => (v === undefined ? fallback : v)),
  set: (key, value) => writeArea('sync', key, value),
  remove: (key) => removeArea('sync', key),
};

/** Storage keys, centralised so nothing drifts. */
export const KEYS = {
  settings: 'kolveen:settings',
  workspaces: 'kolveen:workspaces',
  workspaceCategories: 'kolveen:workspace-categories',
  usage: 'kolveen:usage',
  bookmarks: (videoId) => `kolveen:bookmarks:${videoId}`,
  transcript: (videoId) => `kolveen:transcript:${videoId}`,
};

/**
 * Subscribe to changes made in another tab or another part of the extension, so
 * two YouTube tabs do not drift apart. Returns an unsubscribe function.
 */
export function onChange(handler) {
  const api = globalThis.chrome?.storage?.onChanged;
  if (!api) return () => {};
  const listener = (changes, areaName) => handler(changes, areaName);
  api.addListener(listener);
  return () => api.removeListener(listener);
}

/** Test seam: wipe the in-memory fallback between unit tests. */
export function __resetMemory() {
  memory.local.clear();
  memory.sync.clear();
}
