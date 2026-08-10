/** Small DOM + math helpers shared by every module. */

export function el(tag, className, props = {}) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  for (const [key, value] of Object.entries(props)) {
    if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style') Object.assign(node.style, value);
    else if (key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value !== undefined && value !== null) node.setAttribute(key, value);
  }
  return node;
}

export function iconButton(iconHtml, { className = '', title = '', onClick } = {}) {
  const button = el('button', `icon-btn ${className}`.trim(), {
    type: 'button',
    title,
    'aria-label': title,
    html: iconHtml,
  });
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

let counter = 0;
export const uid = (prefix = 'id') => `${prefix}_${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Escape text that will be interpolated into innerHTML. */
export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
