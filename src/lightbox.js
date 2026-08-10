import { el, iconButton, clamp } from './util.js';
import { icons } from './icons.js';

let active = null;

export function closeLightbox() {
  if (!active) return;
  active.root.remove();
  document.removeEventListener('keydown', active.onKeyDown, true);
  document.body.classList.remove('is-lightbox-open');
  active = null;
}

/** Blow a picture up to nearly the whole screen. */
export function openLightbox(pictures, startIndex = 0) {
  closeLightbox();
  if (!pictures.length) return;
  let index = clamp(startIndex, 0, pictures.length - 1);

  const root = el('div', 'lightbox');
  const frame = el('div', 'lightbox__frame');
  const image = el('img', 'lightbox__img', { alt: '' });
  const caption = el('div', 'lightbox__caption');
  const close = iconButton(icons.close, { className: 'lightbox__close', title: 'Close picture' });

  const render = () => {
    const picture = pictures[index];
    image.src = picture.src;
    caption.textContent = pictures.length > 1
      ? `${picture.caption || 'Picture'} · ${index + 1} / ${pictures.length}`
      : picture.caption || '';
  };

  close.addEventListener('click', closeLightbox);
  root.addEventListener('pointerdown', (event) => {
    if (event.target === root || event.target === frame) closeLightbox();
  });

  const onKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      closeLightbox();
    } else if (event.key === 'ArrowRight' && pictures.length > 1) {
      index = (index + 1) % pictures.length;
      render();
    } else if (event.key === 'ArrowLeft' && pictures.length > 1) {
      index = (index - 1 + pictures.length) % pictures.length;
      render();
    }
  };
  document.addEventListener('keydown', onKeyDown, true);

  frame.append(image, close);
  root.append(frame, caption);
  document.body.appendChild(root);
  document.body.classList.add('is-lightbox-open');
  requestAnimationFrame(() => root.classList.add('is-open'));
  active = { root, onKeyDown };
  render();
}
