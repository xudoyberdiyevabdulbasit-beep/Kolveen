import { el, clamp } from './util.js';

let current = null;

export function closeContextMenu() {
  current?.remove();
  current = null;
}

/** Right-click menu rendered right at the cursor. */
export function openContextMenu(x, y, items) {
  closeContextMenu();
  const menu = el('div', 'ctx-menu', { role: 'menu' });
  for (const item of items) {
    const button = el('button', `ctx-menu__item ${item.danger ? 'is-danger' : ''}`.trim(), {
      type: 'button',
      html: `<span class="ctx-menu__icon">${item.icon || ''}</span><span>${item.label}</span>`,
    });
    button.addEventListener('click', () => {
      closeContextMenu();
      item.onClick?.();
    });
    menu.append(button);
  }
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  menu.style.left = `${clamp(x, 8, window.innerWidth - rect.width - 8)}px`;
  menu.style.top = `${clamp(y, 8, window.innerHeight - rect.height - 8)}px`;
  current = menu;

  const dismiss = (event) => {
    if (menu.contains(event.target)) return;
    closeContextMenu();
  };
  setTimeout(() => {
    document.addEventListener('pointerdown', dismiss, { once: true });
    document.addEventListener('contextmenu', dismiss, { once: true });
  });
  return menu;
}
