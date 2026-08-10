import { el, escapeHtml } from './util.js';
import { icons } from './icons.js';
import { openModal } from './modal.js';
import { createDropZone, pickImageFiles, filesToPictures } from './images.js';
import { createGallery } from './gallery.js';
import { toast } from './toast.js';
import {
  activeMap,
  addMap,
  addPictures,
  addPin,
  deleteActiveMap,
  deletePicture,
  deletePin,
  getState,
  renamePin,
  replacePicture,
} from './state.js';

const field = (label, input) => {
  const wrapper = el('label', 'field');
  wrapper.append(el('span', 'field__label', { text: label }), input);
  return wrapper;
};

const textInput = (placeholder, value = '') =>
  el('input', 'input', { type: 'text', placeholder, value, maxlength: '60', autocomplete: 'off' });

/** Horizontal strip of staged pictures, used before a pin or map exists yet. */
function createStagedStrip(pictures, onChange) {
  const strip = el('div', 'thumbs');
  const render = () => {
    strip.innerHTML = '';
    strip.hidden = pictures.length === 0;
    pictures.forEach((picture) => {
      const thumb = el('div', 'thumb');
      thumb.append(el('img', null, { src: picture.src, alt: '' }));
      const remove = el('button', 'thumb__remove', { type: 'button', title: 'Remove', html: icons.close });
      remove.addEventListener('click', () => {
        const index = pictures.indexOf(picture);
        if (index > -1) pictures.splice(index, 1);
        render();
        onChange?.();
      });
      thumb.append(remove);
      strip.append(thumb);
    });
  };
  render();
  return { el: strip, render };
}

/* ------------------------------------------------------------ pin: create -- */

export function openAddPinDialog({ lon, lat }) {
  const body = el('div', 'stack');
  const name = textInput('e.g. Kyoto, Sahara camp, home…');
  const error = el('div', 'form-error', { hidden: true });
  const pictures = [];
  const strip = createStagedStrip(pictures);
  const zone = createDropZone((added) => {
    pictures.push(...added);
    strip.render();
  });
  body.append(field('Name of the pinpoint', name), zone, strip.el, error);

  const modal = openModal({
    title: 'Add pinpoint',
    body,
    actions: [
      { label: 'Cancel', onClick: (handle) => handle.close() },
      {
        label: 'Create pinpoint',
        variant: 'primary',
        onClick: (handle) => {
          const value = name.value.trim();
          if (!value) {
            error.hidden = false;
            error.textContent = 'Please give the pinpoint a name.';
            name.focus();
            return;
          }
          addPin({ name: value, lon, lat, pictures });
          handle.close('created');
          toast('Drag the orange pinpoint where you want it.', 'info');
        },
      },
    ],
  });
  requestAnimationFrame(() => name.focus());
  return modal;
}

/* ------------------------------------------------------------- pin: edit --- */

export function openEditPinDialog(pin) {
  const body = el('div', 'stack');
  const name = textInput('Pinpoint name', pin.name);
  const gallery = createGallery({
    variant: 'dialog',
    getPictures: () => pin.pictures,
    onAdd: (added) => {
      addPictures(pin.id, added);
      gallery.showLast();
    },
    onReplace: (picture, replacement) => {
      replacePicture(pin.id, picture.id, replacement);
      gallery.render();
    },
    onDelete: (picture) => {
      deletePicture(pin.id, picture.id);
      gallery.render();
    },
  });

  const addButton = el('button', 'btn btn--ghost', { type: 'button', html: `${icons.imagePlus}<span>Add picture</span>` });
  addButton.addEventListener('click', async () => {
    const files = await pickImageFiles({ multiple: true });
    const added = await filesToPictures(files);
    if (!added.length) return;
    addPictures(pin.id, added);
    gallery.showLast();
  });

  const hint = el('p', 'hint', { text: 'Right-click a picture to change or delete it. Use ← and → to flip through them.' });
  body.append(field('Name', name), gallery.el, addButton, hint);

  return openModal({
    title: 'Edit pinpoint',
    body,
    actions: [
      { label: 'Cancel', onClick: (handle) => handle.close() },
      {
        label: 'Save',
        variant: 'primary',
        onClick: (handle) => {
          const value = name.value.trim();
          if (value && value !== pin.name) renamePin(pin.id, value);
          handle.close('saved');
        },
      },
    ],
  });
}

/* ----------------------------------------------------------- pin: delete --- */

export function openDeletePinDialog(pin) {
  const body = el('div', 'stack');
  body.append(
    el('p', 'prose', {
      html: `You want to delete a pinpoint called <strong>“${escapeHtml(pin.name)}”</strong>?`,
    }),
    el('p', 'hint', {
      text: pin.pictures.length
        ? `${pin.pictures.length} picture${pin.pictures.length === 1 ? '' : 's'} will go with it.`
        : 'It has no pictures.',
    }),
  );
  return openModal({
    title: 'Delete pinpoint',
    width: 420,
    body,
    actions: [
      { label: 'Cancel', onClick: (handle) => handle.close() },
      {
        label: 'Delete',
        variant: 'danger',
        onClick: (handle) => {
          deletePin(pin.id);
          handle.close('deleted');
          toast(`Deleted “${pin.name}”.`, 'info');
        },
      },
    ],
  });
}

/* --------------------------------------------------------- pictures: add --- */

export function openAddPictureDialog(pin, { onAdded } = {}) {
  const body = el('div', 'stack');
  const zone = createDropZone((added) => {
    addPictures(pin.id, added);
    onAdded?.(added);
    handle.close('added');
    toast(added.length === 1 ? 'Picture added.' : `${added.length} pictures added.`, 'info');
  });
  body.append(zone, el('p', 'hint', { text: 'Once a pinpoint holds more than one picture, arrows appear on both sides of the popup.' }));
  const handle = openModal({ title: `Add a picture to “${pin.name}”`, width: 460, body, actions: [{ label: 'Cancel', onClick: (h) => h.close() }] });
  return handle;
}

/* ------------------------------------------------------------ map: create -- */

export function openAddMapDialog() {
  const body = el('div', 'stack');
  const name = textInput('e.g. Travel wishlist, Mars colony…');
  const error = el('div', 'form-error', { hidden: true });
  const pictures = [];
  const strip = createStagedStrip(pictures);
  const zone = createDropZone(
    (added) => {
      pictures.splice(0, pictures.length, added[0]);
      strip.render();
    },
    { multiple: false, label: 'Drop a cover picture here' },
  );
  body.append(field('Name of the map', name), zone, strip.el, error);

  const modal = openModal({
    title: 'Add full map',
    body,
    actions: [
      { label: 'Cancel', onClick: (handle) => handle.close() },
      {
        label: 'Create map',
        variant: 'primary',
        onClick: (handle) => {
          const value = name.value.trim();
          if (!value) {
            error.hidden = false;
            error.textContent = 'Please give the map a name.';
            name.focus();
            return;
          }
          addMap({ name: value, cover: pictures[0]?.src || null });
          handle.close('created');
          toast(`“${value}” is ready — it starts with no pinpoints.`, 'info');
        },
      },
    ],
  });
  requestAnimationFrame(() => name.focus());
  return modal;
}

/* ------------------------------------------------------------ map: delete -- */

export function openDeleteMapDialog() {
  const map = activeMap();
  if (getState().maps.length <= 1) {
    toast('This is your only map — add another one before deleting it.', 'warn');
    return null;
  }
  const body = el('div', 'stack');
  body.append(
    el('p', 'prose', {
      html: `Are you sure you want to delete the map <strong>“${escapeHtml(map.name)}”</strong>?`,
    }),
    el('p', 'hint', {
      text: `It holds ${map.pins.length} pinpoint${map.pins.length === 1 ? '' : 's'}, and they will be deleted too.`,
    }),
  );
  return openModal({
    title: 'Delete map',
    width: 440,
    body,
    actions: [
      { label: 'Cancel', onClick: (handle) => handle.close() },
      {
        label: 'Delete map',
        variant: 'danger',
        onClick: (handle) => {
          const name = map.name;
          if (deleteActiveMap()) toast(`Deleted “${name}”.`, 'info');
          handle.close('deleted');
        },
      },
    ],
  });
}
