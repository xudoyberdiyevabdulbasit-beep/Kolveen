import { el, iconButton, clamp } from './util.js';
import { icons } from './icons.js';
import { createGallery } from './gallery.js';
import { openAddPictureDialog } from './dialogs.js';
import { addPictures, deletePicture, findPin, getState, replacePicture, subscribe } from './state.js';
import { closeContextMenu } from './contextmenu.js';

const TAIL_INSET = 26;
// Marker glyph (36px) plus the tail plus a little breathing room.
const PIN_CLEARANCE = 56;
const EDGE = 10;

let current = null;
let justClosed = { id: null, at: 0 };
let mapView = null;

export function initPopups(view) {
  mapView = view;
  mapView.onViewChange(() => reposition());

  document.addEventListener('pointerdown', (event) => {
    if (!current) return;
    if (current.root.contains(event.target)) return;
    if (event.target.closest('.modal-backdrop, .lightbox, .ctx-menu')) return;
    dismiss();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && current && !document.body.classList.contains('is-modal-open')) closePopup();
  });

  subscribe(() => {
    if (!current) return;
    const pin = findPin(current.pin.id);
    if (!pin || getState().activeMapId !== current.mapId) {
      closePopup();
      return;
    }
    current.pin = pin;
    current.title.textContent = pin.name;
    current.gallery.render();
    reposition();
  });
}

/** Closing because the user pressed somewhere else. */
function dismiss() {
  const id = current.pin.id;
  closePopup();
  justClosed = { id, at: performance.now() };
}

export function closePopup() {
  if (!current) return;
  current.root.remove();
  closeContextMenu();
  current = null;
}

/** Clicking a pin opens its popup; clicking it again closes it. */
export function togglePopup(pin) {
  if (current?.pin.id === pin.id) {
    closePopup();
    return;
  }
  if (justClosed.id === pin.id && performance.now() - justClosed.at < 400) {
    justClosed = { id: null, at: 0 };
    return;
  }
  openPopup(pin);
}

export function openPopup(pin) {
  closePopup();
  const root = el('div', 'bubble');
  const tail = el('span', 'bubble__tail');

  const head = el('div', 'bubble__head');
  const add = iconButton(icons.imagePlus, {
    className: 'bubble__btn',
    title: 'Add another picture',
    onClick: () => openAddPictureDialog(pin, { onAdded: () => gallery.showLast() }),
  });
  const title = el('div', 'bubble__title', { text: pin.name });
  const close = iconButton(icons.close, { className: 'bubble__btn', title: 'Close', onClick: () => closePopup() });
  head.append(add, title, close);

  const gallery = createGallery({
    variant: 'popup',
    getPictures: () => findPin(pin.id)?.pictures || [],
    onAdd: (pictures) => {
      addPictures(pin.id, pictures);
      gallery.showLast();
    },
    onReplace: (picture, replacement) => replacePicture(pin.id, picture.id, replacement),
    onDelete: (picture) => deletePicture(pin.id, picture.id),
  });

  root.append(tail, head, gallery.el);
  document.body.appendChild(root);
  current = { pin, root, tail, title, gallery, mapId: getState().activeMapId };
  reposition();
  requestAnimationFrame(() => root.classList.add('is-open'));
}

/**
 * Place the bubble beside its pin, Telegram style: the tail sits on the side of
 * the bubble that faces the pin, and always points straight at it.
 */
function reposition() {
  if (!current || !mapView) return;
  const anchor = mapView.pinAnchor(current.pin.id);
  if (!anchor) {
    // The pin scrolled out of the map view, so its bubble goes with it.
    closePopup();
    return;
  }
  const { root, tail } = current;
  const box = root.getBoundingClientRect();
  const viewportRect = anchor.viewportRect;
  const hSide = anchor.x < viewportRect.left + viewportRect.width / 2 ? 'left' : 'right';
  let vSide = anchor.y < viewportRect.top + viewportRect.height / 2 ? 'top' : 'bottom';

  let top = vSide === 'top' ? anchor.y + 14 : anchor.y - PIN_CLEARANCE - box.height;
  if (vSide === 'bottom' && top < EDGE) {
    vSide = 'top';
    top = anchor.y + 14;
  } else if (vSide === 'top' && top + box.height > window.innerHeight - EDGE) {
    vSide = 'bottom';
    top = anchor.y - PIN_CLEARANCE - box.height;
  }

  let left = hSide === 'right' ? anchor.x + TAIL_INSET - box.width : anchor.x - TAIL_INSET;
  left = clamp(left, EDGE, Math.max(EDGE, window.innerWidth - box.width - EDGE));
  top = clamp(top, EDGE, Math.max(EDGE, window.innerHeight - box.height - EDGE));

  root.dataset.vside = vSide;
  root.dataset.hside = hSide;
  root.style.left = `${Math.round(left)}px`;
  root.style.top = `${Math.round(top)}px`;
  tail.style.left = `${Math.round(clamp(anchor.x - left, 18, Math.max(18, box.width - 18)))}px`;
}
