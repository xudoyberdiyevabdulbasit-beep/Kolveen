import { el, iconButton, clamp } from './util.js';
import { icons } from './icons.js';
import { openLightbox } from './lightbox.js';
import { openContextMenu } from './contextmenu.js';
import { pickImageFiles, filesToPictures } from './images.js';

/**
 * The picture viewer shared by pin popups and the edit dialog: one picture at a
 * time, arrows on both flanks, click to enlarge, right-click to change/delete.
 */
export function createGallery({ getPictures, onAdd, onReplace, onDelete, variant = 'popup' }) {
  let index = 0;

  const root = el('div', `gallery gallery--${variant}`);
  const frame = el('div', 'gallery__frame');
  const image = el('img', 'gallery__img', { alt: '', draggable: 'false' });
  const empty = el('div', 'gallery__empty');
  empty.innerHTML = `<div class="gallery__empty-icon">${icons.imagePlus}</div><div>No picture yet</div>`;
  const expandHint = el('span', 'gallery__hint', { html: icons.expand });

  const prev = iconButton(icons.arrowLeft, { className: 'gallery__nav gallery__nav--prev', title: 'Previous picture' });
  const next = iconButton(icons.arrowRight, { className: 'gallery__nav gallery__nav--next', title: 'Next picture' });
  const meta = el('div', 'gallery__meta');
  const caption = el('span', 'gallery__caption');
  const count = el('span', 'gallery__count');
  meta.append(caption, count);

  const step = (delta) => {
    const pictures = getPictures();
    if (pictures.length < 2) return;
    index = (index + delta + pictures.length) % pictures.length;
    render();
  };
  prev.addEventListener('click', (event) => {
    event.stopPropagation();
    step(-1);
  });
  next.addEventListener('click', (event) => {
    event.stopPropagation();
    step(1);
  });

  image.addEventListener('click', () => openLightbox(getPictures(), index));

  image.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    event.stopPropagation();
    const picture = getPictures()[index];
    if (!picture) return;
    const items = [];
    if (onReplace) {
      items.push({
        label: 'Change picture',
        icon: icons.swap,
        onClick: async () => {
          const files = await pickImageFiles({ multiple: false });
          const [replacement] = await filesToPictures(files.slice(0, 1));
          if (replacement) onReplace(picture, replacement);
        },
      });
    }
    if (onAdd) {
      items.push({
        label: 'Add another picture',
        icon: icons.imagePlus,
        onClick: async () => {
          const files = await pickImageFiles({ multiple: true });
          const pictures = await filesToPictures(files);
          if (pictures.length) onAdd(pictures);
        },
      });
    }
    if (onDelete) {
      items.push({ label: 'Delete picture', icon: icons.trash, danger: true, onClick: () => onDelete(picture) });
    }
    if (items.length) openContextMenu(event.clientX, event.clientY, items);
  });

  empty.addEventListener('click', async () => {
    if (!onAdd) return;
    const files = await pickImageFiles({ multiple: true });
    const pictures = await filesToPictures(files);
    if (pictures.length) onAdd(pictures);
  });

  frame.append(image, expandHint, empty, prev, next);
  root.append(frame, meta);

  function render() {
    const pictures = getPictures();
    index = pictures.length ? clamp(index, 0, pictures.length - 1) : 0;
    const picture = pictures[index];
    root.classList.toggle('is-empty', !picture);
    prev.hidden = pictures.length < 2;
    next.hidden = pictures.length < 2;
    if (picture) {
      image.src = picture.src;
      caption.textContent = picture.caption || '';
      count.textContent = pictures.length > 1 ? `${index + 1} / ${pictures.length}` : '';
    } else {
      image.removeAttribute('src');
      caption.textContent = '';
      count.textContent = '';
    }
  }

  render();
  return {
    el: root,
    render,
    showLast() {
      index = Math.max(0, getPictures().length - 1);
      render();
    },
  };
}
