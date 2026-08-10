import { toast } from './toast.js';

const KEY = 'kolveen.atlas.v1';

export function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    toast('Local storage is blocked, so nothing will be saved.', 'warn');
    return null;
  }
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.maps) || parsed.maps.length === 0) return null;
    return parsed;
  } catch {
    toast('Saved atlas was unreadable, starting from the default map.', 'warn');
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    return true;
  } catch (error) {
    const full = error instanceof DOMException && /quota/i.test(error.name + error.message);
    toast(
      full
        ? 'Local storage is full — remove a few pictures to keep saving.'
        : 'Could not save to local storage.',
      'error',
    );
    return false;
  }
}
