import { el, uid } from './util.js';
import { icons } from './icons.js';
import { toast } from './toast.js';

const MAX_EDGE = 1600;
const QUALITY = 0.85;

/** Open the OS file picker and resolve with the chosen image files. */
export function pickImageFiles({ multiple = true } = {}) {
  return new Promise((resolve) => {
    const input = el('input', null, { type: 'file', accept: 'image/*', style: { display: 'none' } });
    if (multiple) input.multiple = true;
    input.addEventListener('change', () => {
      const files = [...(input.files || [])];
      input.remove();
      resolve(files);
    });
    // A cancelled dialog fires no `change` event in older engines; `cancel` covers it.
    input.addEventListener('cancel', () => {
      input.remove();
      resolve([]);
    });
    document.body.appendChild(input);
    input.click();
  });
}

const readAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('decode failed'));
    image.src = src;
  });

/**
 * Turn a File into a stored picture. Photos are re-encoded down to at most
 * 1600px on the long edge, because localStorage only holds a few megabytes and
 * a modern camera picture alone would blow the whole budget.
 */
export async function fileToPicture(file) {
  const original = await readAsDataUrl(file);
  const caption = file.name.replace(/\.[^.]+$/, '');
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') {
    return { id: uid('pic'), src: original, caption };
  }
  try {
    const image = await loadImage(original);
    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.round(image.naturalWidth * scale);
    const height = Math.round(image.naturalHeight * scale);
    const canvas = el('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0, width, height);
    const encoded = canvas.toDataURL('image/jpeg', QUALITY);
    return { id: uid('pic'), src: encoded.length < original.length ? encoded : original, caption };
  } catch {
    return { id: uid('pic'), src: original, caption };
  }
}

export async function filesToPictures(files) {
  const images = files.filter((file) => file.type.startsWith('image/'));
  if (images.length !== files.length) toast('Skipped files that are not images.', 'warn');
  return Promise.all(images.map(fileToPicture));
}

/**
 * The "drop a picture or choose it from your files" surface used by every
 * dialog that accepts pictures.
 */
export function createDropZone(onPictures, { multiple = true, label = 'Drop a picture here' } = {}) {
  const zone = el('div', 'dropzone', { tabindex: '0', role: 'button' });
  zone.innerHTML = `
    <div class="dropzone__icon">${icons.upload}</div>
    <div class="dropzone__label">${label}</div>
    <div class="dropzone__hint">or click to choose from your files</div>`;

  const handleFiles = async (files) => {
    if (!files.length) return;
    zone.classList.add('is-busy');
    const pictures = await filesToPictures(multiple ? files : files.slice(0, 1));
    zone.classList.remove('is-busy');
    if (pictures.length) onPictures(pictures);
  };

  const browse = async () => handleFiles(await pickImageFiles({ multiple }));
  zone.addEventListener('click', browse);
  zone.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      browse();
    }
  });
  ['dragenter', 'dragover'].forEach((type) =>
    zone.addEventListener(type, (event) => {
      event.preventDefault();
      zone.classList.add('is-over');
    }),
  );
  ['dragleave', 'dragend'].forEach((type) =>
    zone.addEventListener(type, () => zone.classList.remove('is-over')),
  );
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('is-over');
    handleFiles([...(event.dataTransfer?.files || [])]);
  });
  return zone;
}
