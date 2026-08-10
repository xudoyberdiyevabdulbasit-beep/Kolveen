import { loadState, saveState } from './storage.js';
import { createDefaultState } from './defaults.js';
import { uid, clamp } from './util.js';
import { LAT_TOP, LAT_BOTTOM } from './data/world-map.js';

let state = loadState() || createDefaultState();
const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function commit() {
  saveState(state);
  for (const listener of [...listeners]) listener(state);
}

export function activeMap() {
  return state.maps.find((map) => map.id === state.activeMapId) || state.maps[0];
}

export function activeMapIndex() {
  const index = state.maps.findIndex((map) => map.id === state.activeMapId);
  return index === -1 ? 0 : index;
}

export function findPin(pinId) {
  return activeMap().pins.find((pin) => pin.id === pinId) || null;
}

/* ---------------------------------------------------------------- maps ---- */

export function addMap({ name, cover }) {
  const map = { id: uid('map'), name, cover: cover || null, createdAt: Date.now(), pins: [] };
  state.maps.push(map);
  state.activeMapId = map.id;
  commit();
  return map;
}

export function deleteActiveMap() {
  if (state.maps.length <= 1) return false;
  const index = activeMapIndex();
  state.maps.splice(index, 1);
  state.activeMapId = state.maps[Math.min(index, state.maps.length - 1)].id;
  commit();
  return true;
}

export function stepMap(delta) {
  if (state.maps.length <= 1) return;
  const next = (activeMapIndex() + delta + state.maps.length) % state.maps.length;
  state.activeMapId = state.maps[next].id;
  commit();
}

/* ---------------------------------------------------------------- pins ---- */

export function addPin({ name, lon, lat, pictures = [] }) {
  const pin = {
    id: uid('pin'),
    name,
    lon,
    lat,
    placed: false,
    createdAt: Date.now(),
    pictures,
  };
  activeMap().pins.push(pin);
  commit();
  return pin;
}

export function movePin(pinId, lon, lat) {
  const pin = findPin(pinId);
  if (!pin) return;
  pin.lon = clamp(lon, -180, 180);
  pin.lat = clamp(lat, LAT_BOTTOM, LAT_TOP);
  pin.placed = true;
  commit();
}

export function renamePin(pinId, name) {
  const pin = findPin(pinId);
  if (!pin) return;
  pin.name = name;
  commit();
}

export function deletePin(pinId) {
  const map = activeMap();
  const index = map.pins.findIndex((pin) => pin.id === pinId);
  if (index === -1) return;
  map.pins.splice(index, 1);
  commit();
}

/* ------------------------------------------------------------ pictures ---- */

export function addPictures(pinId, pictures) {
  const pin = findPin(pinId);
  if (!pin || !pictures.length) return;
  pin.pictures.push(...pictures);
  commit();
}

export function replacePicture(pinId, pictureId, picture) {
  const pin = findPin(pinId);
  if (!pin) return;
  const index = pin.pictures.findIndex((item) => item.id === pictureId);
  if (index === -1) return;
  pin.pictures[index] = { ...picture, id: pictureId };
  commit();
}

export function deletePicture(pinId, pictureId) {
  const pin = findPin(pinId);
  if (!pin) return;
  pin.pictures = pin.pictures.filter((item) => item.id !== pictureId);
  commit();
}
