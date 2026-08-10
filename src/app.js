import { el, iconButton } from './util.js';
import { icons } from './icons.js';
import { createMapView } from './mapview.js';
import { initPopups, togglePopup, closePopup } from './popup.js';
import {
  openAddMapDialog,
  openAddPinDialog,
  openDeleteMapDialog,
  openDeletePinDialog,
  openEditPinDialog,
} from './dialogs.js';
import { activeMap, activeMapIndex, getState, stepMap, subscribe } from './state.js';
import { toast } from './toast.js';

const viewport = document.getElementById('viewport');
const canvas = document.getElementById('mapCanvas');
const pinLayer = document.getElementById('pinLayer');
const pinTools = document.getElementById('pinTools');
const mapTools = document.getElementById('mapTools');
const identity = document.getElementById('mapIdentity');

const mapView = createMapView({ viewport, canvas, pinLayer });
initPopups(mapView);

mapView.onPinActivate((pin) => togglePopup(pin));
mapView.onToolDrop((kind, pin) => {
  closePopup();
  if (kind === 'delete') openDeletePinDialog(pin);
  else openEditPinDialog(pin);
});

/* ------------------------------------------------------- pinpoint toolbar -- */

const addPinButton = iconButton(icons.pinPlus, {
  className: 'tool',
  title: 'Add pinpoint',
  onClick: () => {
    closePopup();
    const { lon, lat } = mapView.centerLonLat();
    openAddPinDialog({ lon, lat });
  },
});

/** Tools that work by being dragged onto a pinpoint. */
function dragTool(kind, icon, title, hint) {
  const button = iconButton(icon, { className: `tool tool--${kind}`, title });
  button.addEventListener('pointerdown', (event) => {
    closePopup();
    mapView.startToolDrag(kind, event, icon, { onCancel: () => toast(hint, 'info') });
  });
  return button;
}

pinTools.append(
  addPinButton,
  el('span', 'toolbar__divider'),
  dragTool('delete', icons.trash, 'Delete pinpoint — drag me onto a pinpoint', 'Drag the bin onto a pinpoint to delete it.'),
  dragTool('edit', icons.pencil, 'Edit pinpoint — drag me onto a pinpoint', 'Drag the pencil onto a pinpoint to edit it.'),
);

/* ------------------------------------------------------------ map toolbar -- */

const zoomOut = iconButton(icons.minus, {
  className: 'tool',
  title: 'Zoom out',
  onClick: () => mapView.zoomBy(1 / mapView.zoomStep),
});
const zoomLabel = el('span', 'toolbar__readout');
const zoomIn = iconButton(icons.plus, {
  className: 'tool',
  title: 'Zoom in',
  onClick: () => mapView.zoomBy(mapView.zoomStep),
});
const addMapButton = iconButton(icons.mapPlus, { className: 'tool', title: 'Add full map', onClick: () => openAddMapDialog() });
const deleteMapButton = iconButton(icons.mapMinus, { className: 'tool tool--delete', title: 'Delete this map', onClick: () => openDeleteMapDialog() });
const prevMap = iconButton(icons.arrowLeft, { className: 'tool', title: 'Previous map', onClick: () => stepMap(-1) });
const nextMap = iconButton(icons.arrowRight, { className: 'tool', title: 'Next map', onClick: () => stepMap(1) });
const mapReadout = el('span', 'toolbar__readout');

mapTools.append(
  zoomOut,
  zoomLabel,
  zoomIn,
  el('span', 'toolbar__divider'),
  addMapButton,
  deleteMapButton,
  el('span', 'toolbar__divider'),
  prevMap,
  mapReadout,
  nextMap,
);

/* -------------------------------------------------------------- chrome ----- */

function renderIdentity() {
  const map = activeMap();
  const state = getState();
  identity.innerHTML = '';
  const badge = el('div', 'identity__badge');
  if (map.cover) badge.append(el('img', null, { src: map.cover, alt: '' }));
  else badge.innerHTML = icons.globe;
  const text = el('div', 'identity__text');
  text.append(
    el('span', 'identity__name', { text: map.name }),
    el('span', 'identity__meta', {
      text: `${map.pins.length} pinpoint${map.pins.length === 1 ? '' : 's'} · map ${activeMapIndex() + 1} of ${state.maps.length}`,
    }),
  );
  identity.append(badge, text);

  const single = state.maps.length <= 1;
  prevMap.disabled = single;
  nextMap.disabled = single;
  deleteMapButton.disabled = single;
  mapReadout.textContent = `${activeMapIndex() + 1} / ${state.maps.length}`;
}

function renderZoom() {
  zoomLabel.textContent = `×${mapView.zoomLevel().toFixed(1)}`;
}

subscribe(renderIdentity);
mapView.onViewChange(renderZoom);
renderIdentity();
renderZoom();
