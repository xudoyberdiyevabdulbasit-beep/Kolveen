import { el, iconButton } from './util.js';
import { icons } from './icons.js';

let openModals = 0;

/**
 * A single stacking modal: dimmed backdrop, glass card, optional footer
 * buttons. Escape and a backdrop click both dismiss it.
 */
export function openModal({ title, body, actions = [], onClose, width }) {
  const backdrop = el('div', 'modal-backdrop');
  const card = el('div', 'modal', width ? { style: { '--modal-width': `${width}px` } } : {});
  const head = el('div', 'modal__head');
  head.append(el('h2', 'modal__title', { text: title }));

  const handle = {
    close(reason = 'dismiss') {
      if (!backdrop.isConnected) return;
      backdrop.remove();
      document.removeEventListener('keydown', onKeyDown, true);
      openModals -= 1;
      if (openModals === 0) document.body.classList.remove('is-modal-open');
      onClose?.(reason);
    },
    card,
  };

  head.append(iconButton(icons.close, { className: 'icon-btn--ghost', title: 'Close', onClick: () => handle.close() }));
  card.append(head);

  const content = el('div', 'modal__body');
  content.append(body);
  card.append(content);

  if (actions.length) {
    const footer = el('div', 'modal__foot');
    for (const action of actions) {
      const button = el('button', `btn ${action.variant ? `btn--${action.variant}` : ''}`.trim(), {
        type: 'button',
        text: action.label,
      });
      button.addEventListener('click', () => action.onClick?.(handle));
      if (action.autofocus) requestAnimationFrame(() => button.focus());
      footer.append(button);
      action.el = button;
    }
    card.append(footer);
  }

  backdrop.append(card);
  backdrop.addEventListener('pointerdown', (event) => {
    if (event.target === backdrop) handle.close();
  });

  function onKeyDown(event) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      handle.close('escape');
    }
  }
  document.addEventListener('keydown', onKeyDown, true);

  document.body.appendChild(backdrop);
  document.body.classList.add('is-modal-open');
  openModals += 1;
  requestAnimationFrame(() => backdrop.classList.add('is-open'));
  return handle;
}
