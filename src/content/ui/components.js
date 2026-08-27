/**
 * Reusable UI pieces: panels, modals, confirmations, chips, switches and the
 * growing note field. Kept in one place so every Kolveen surface looks and
 * behaves the same.
 */

import { el, clear, focusSoon, isolateKeys } from './dom.js';

/**
 * A panel anchored under the Kolveen bar. Panels are the working surfaces
 * (Search, Jump, Bookmarks, Settings) and only one is open at a time.
 */
export function panel({ title, wide = false, onClose, body, foot, flush = false }) {
  const bodyEl = el('div.k-body');
  if (flush) bodyEl.classList.add('is-flush');
  if (body) bodyEl.append(...[body].flat().filter(Boolean));

  const head = el('div.k-head',
    {},
    el('h2', { text: title }),
    el('button.k-btn.is-icon', { text: '✕', attrs: { 'aria-label': 'Close' }, on: { click: onClose } }),
  );

  const root = el('div.k-panel');
  if (wide) root.classList.add('is-wide');
  root.append(head, bodyEl);
  if (foot) root.append(el('div.k-foot', {}, ...[foot].flat().filter(Boolean)));
  return { root, body: bodyEl, head };
}

/** A modal centred over the video, with a scrim. Used for decisions. */
export function modal({ title, body, foot, onClose, splitFoot = false }) {
  const bodyEl = el('div.k-body');
  if (body) bodyEl.append(...[body].flat().filter(Boolean));

  const dialog = el('div.k-modal', { attrs: { role: 'dialog', 'aria-modal': 'true' } });
  dialog.append(
    el('div.k-head', {}, el('h2', { text: title }),
      el('button.k-btn.is-icon', { text: '✕', attrs: { 'aria-label': 'Close' }, on: { click: () => onClose?.() } })),
    bodyEl,
  );
  if (foot) {
    const footEl = el('div.k-foot', {}, ...[foot].flat().filter(Boolean));
    if (splitFoot) footEl.classList.add('is-split');
    dialog.append(footEl);
  }

  const scrim = el('div.k-modal-scrim', {
    on: {
      click: (event) => { if (event.target === scrim) onClose?.(); },
    },
  }, dialog);
  isolateKeys(scrim);
  scrim.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') { event.stopPropagation(); onClose?.(); }
  });
  return { root: scrim, body: bodyEl, dialog };
}

export function button(label, { variant = '', onClick, disabled = false, title } = {}) {
  // Note the leading `button`: `el` reads the tag name from before the first
  // dot, so omitting it would silently create a `<k-btn>` custom element that
  // looks vaguely right but is not a button to CSS or to assistive technology.
  const variants = variant.split(' ').filter(Boolean).map((v) => `is-${v}`);
  return el(['button', 'k-btn', ...variants].join('.'), {
    text: label,
    attrs: { disabled: disabled || undefined, title: title ?? undefined, type: 'button' },
    on: onClick ? { click: onClick } : undefined,
  });
}

/**
 * A yes/no confirmation. Deleting a workspace or a bookmark must never happen
 * on a single click.
 */
export function confirmDialog({ title = 'Are you sure?', message, confirmLabel = 'Delete', onConfirm, onCancel }) {
  const { root } = modal({
    title,
    body: el('p.k-note', { text: message }),
    onClose: onCancel,
    foot: [
      button('Cancel', { variant: 'ghost', onClick: onCancel }),
      button(confirmLabel, { variant: 'primary', onClick: onConfirm }),
    ],
  });
  return root;
}

export function field(label, control) {
  return el('label.k-field', {}, el('span.k-label', { text: label }), control);
}

export function input({ placeholder = '', value = '', onInput, onEnter, type = 'text' } = {}) {
  const node = el('input.k-input', {
    attrs: { type, placeholder, spellcheck: 'false' },
    on: {
      input: (event) => onInput?.(event.target.value, event),
      keydown: (event) => { if (event.key === 'Enter') onEnter?.(event.target.value, event); },
    },
  });
  node.value = value;
  isolateKeys(node);
  return node;
}

/**
 * The bookmark note field.
 *
 * It starts at one line, grows a line at a time as the text wraps, stops
 * growing at four visible lines and then scrolls — while still accepting as
 * much text as the user wants to write.
 */
export function growingTextarea({ placeholder = 'Add a note…', value = '', maxLines = 4 } = {}) {
  const node = el('textarea.k-textarea', { attrs: { placeholder, rows: '1' } });
  node.value = value;
  isolateKeys(node);

  const resize = () => {
    node.style.height = 'auto';
    const lineHeight = Number.parseFloat(getComputedStyle(node).lineHeight) || 18;
    const padding = node.offsetHeight - node.clientHeight
      + Number.parseFloat(getComputedStyle(node).paddingTop)
      + Number.parseFloat(getComputedStyle(node).paddingBottom);
    const cap = lineHeight * maxLines + padding;
    node.style.height = `${Math.min(node.scrollHeight, cap)}px`;
  };

  node.addEventListener('input', resize);
  requestAnimationFrame(resize);
  return node;
}

/** A scrollable chip list. Categories use this everywhere. */
export function chipList(items, { selectedId, onSelect, includeAllOption = false } = {}) {
  const wrap = el('div.k-chips');
  const render = () => {
    clear(wrap);
    if (includeAllOption) wrap.append(chip({ id: 'all', name: 'All Categories' }, selectedId === 'all', onSelect));
    for (const item of items) wrap.append(chip(item, selectedId === item.id, onSelect));
  };
  render();
  return { root: wrap, setSelected(id) { selectedId = id; render(); }, setItems(next) { items = next; render(); } };
}

function chip(item, selected, onSelect) {
  const node = el('button.k-chip', {
    text: item.name,
    attrs: { type: 'button' },
    on: { click: () => onSelect?.(item.id, item) },
  });
  if (selected) node.classList.add('is-selected');
  if (item.builtin) node.classList.add('is-muted');
  return node;
}

export function switchControl({ checked = false, disabled = false, onChange, label } = {}) {
  const node = el('button.k-switch', {
    attrs: {
      type: 'button',
      role: 'switch',
      'aria-checked': String(Boolean(checked)),
      'aria-label': label ?? 'Toggle',
      disabled: disabled || undefined,
    },
    on: {
      click: () => {
        const next = node.getAttribute('aria-checked') !== 'true';
        node.setAttribute('aria-checked', String(next));
        onChange?.(next);
      },
    },
  });
  return node;
}

export function toggleRow({ title, description, checked, disabled, premium, onChange }) {
  const text = el('div.k-toggle-text', {},
    el('strong', {}, title, premium ? el('span.k-badge', { text: 'Premium' }) : null),
    description ? el('span.k-note', { text: description }) : null,
  );
  const control = switchControl({ checked, disabled, onChange, label: title });
  return el('div.k-toggle-row', {}, text, control);
}

/** A row that reveals more detail when its `⌄` is pressed. */
export function expandable({ head, detail, onOpen }) {
  const root = el('div.k-expand');
  const bodyEl = el('div.k-expand-body');
  let open = false;
  let built = false;

  const toggle = el('button.k-expand-open', {
    text: '⌄',
    attrs: { type: 'button', 'aria-label': 'Show details', 'aria-expanded': 'false' },
    on: {
      click: (event) => {
        event.stopPropagation();
        open = !open;
        root.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        if (open && !built) { built = true; bodyEl.append(...[detail()].flat().filter(Boolean)); onOpen?.(); }
        bodyEl.style.display = open ? '' : 'none';
      },
    },
  });

  bodyEl.style.display = 'none';
  const headEl = el('div.k-expand-head', {}, ...[head].flat().filter(Boolean), toggle);
  root.append(headEl, bodyEl);
  return { root, head: headEl };
}

export function keyValue(pairs) {
  const list = el('dl.k-section');
  for (const [key, value] of pairs) {
    if (value === null || value === undefined || value === '') continue;
    list.append(el('div.k-kv', {}, el('dt', { text: key }), el('dd', {}, value)));
  }
  return list;
}

export function emptyState(message) {
  return el('div.k-empty', { text: message });
}

export { el, clear, focusSoon, isolateKeys };
