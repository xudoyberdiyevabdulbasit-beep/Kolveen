import { el } from './util.js';

let host = null;

export function toast(message, kind = 'info') {
  if (!host) {
    host = el('div', 'toast-host');
    document.body.appendChild(host);
  }
  const node = el('div', `toast toast--${kind}`, { text: message });
  host.appendChild(node);
  setTimeout(() => node.classList.add('is-leaving'), 3200);
  setTimeout(() => node.remove(), 3600);
}
