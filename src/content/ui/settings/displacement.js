/**
 * Settings → Displacement: which functions are in the menu, and in what order.
 *
 * Two drop zones. The Menu Viewer mirrors the real menu, left to right;
 * Remaining Functions holds everything currently out of it. Dragging between
 * the zones adds or removes a function from the menu; dragging within the Menu
 * Viewer reorders it, the way browser tabs work.
 *
 * One invariant is enforced here rather than merely discouraged: Settings can be
 * moved anywhere *within* the menu but can never be dropped into Remaining
 * Functions. Allowing it would leave the user with no route back into Settings
 * to undo the mistake.
 */

import { panel, button, el, clear } from '../components.js';
import { FUNCTIONS, DEFAULT_MENU, DEFAULT_REMAINING } from '../../../core/settings.js';

export function displacementPanel(ctx) {
  const view = panel({ title: 'Displacement', wide: true, onClose: () => ctx.closePanel() });

  let menu = [...ctx.settings.displacement.menu];
  let remaining = [...ctx.settings.displacement.remaining];
  let dragging = null;

  const menuZone = el('div.k-dropzone', { dataset: { zone: 'menu' } });
  const remainingZone = el('div.k-dropzone', { dataset: { zone: 'remaining' } });

  view.body.append(
    el('div.k-section', {},
      el('h3', { text: 'Menu Viewer' }),
      el('div.k-note', { text: 'This is your Kolveen menu, left to right. The K button always sits at the right-hand end.' }),
      menuZone,
    ),
    el('div.k-divider'),
    el('div.k-section', {},
      el('h3', { text: 'Remaining Functions' }),
      el('div.k-note', { text: 'Out of the menu, but still available here in Settings.' }),
      remainingZone,
    ),
    el('div.k-row', {},
      button('Reset to defaults', {
        variant: 'ghost',
        onClick: async () => {
          menu = [...DEFAULT_MENU];
          remaining = [...DEFAULT_REMAINING];
          await commit();
        },
      }),
    ),
  );

  function chipFor(id, zone) {
    const meta = FUNCTIONS[id];
    if (!meta) return null;
    const chip = el('div.k-drag', {
      attrs: { draggable: 'true', title: meta.title },
      dataset: { id, zone },
    },
      el('span', { text: meta.label }),
      meta.premium ? el('span.k-badge', { text: 'Premium' }) : null,
      meta.fixed ? el('span.k-pin', { text: 'pinned' }) : null,
    );

    chip.addEventListener('dragstart', (event) => {
      dragging = { id, from: zone };
      chip.classList.add('is-dragging');
      event.dataTransfer.effectAllowed = 'move';
      // Some browsers refuse to start a drag without any payload.
      event.dataTransfer.setData('text/plain', id);
    });
    chip.addEventListener('dragend', () => {
      chip.classList.remove('is-dragging');
      dragging = null;
      for (const zoneEl of [menuZone, remainingZone]) zoneEl.classList.remove('is-over');
    });
    return chip;
  }

  function render() {
    clear(menuZone);
    for (const id of menu) menuZone.append(chipFor(id, 'menu'));
    clear(remainingZone);
    if (remaining.length === 0) remainingZone.append(el('span.k-note', { text: 'Everything is in the menu.' }));
    for (const id of remaining) remainingZone.append(chipFor(id, 'remaining'));
  }

  /**
   * Where in the zone the pointer is, in list-index terms. Chips wrap onto
   * several rows, so we only compare horizontally against chips whose row the
   * pointer is actually in.
   */
  function indexAtPoint(zoneEl, x, y) {
    const chips = [...zoneEl.querySelectorAll('.k-drag:not(.is-dragging)')];
    for (let i = 0; i < chips.length; i += 1) {
      const rect = chips[i].getBoundingClientRect();
      const sameRow = y >= rect.top && y <= rect.bottom;
      if (sameRow && x < rect.left + rect.width / 2) return i;
      if (y < rect.top) return i;
    }
    return chips.length;
  }

  function wireZone(zoneEl, name) {
    zoneEl.addEventListener('dragover', (event) => {
      if (!dragging) return;
      // Settings may never leave the menu.
      if (name === 'remaining' && FUNCTIONS[dragging.id]?.fixed) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      zoneEl.classList.add('is-over');
    });
    zoneEl.addEventListener('dragleave', (event) => {
      if (event.target === zoneEl) zoneEl.classList.remove('is-over');
    });
    zoneEl.addEventListener('drop', async (event) => {
      if (!dragging) return;
      if (name === 'remaining' && FUNCTIONS[dragging.id]?.fixed) return;
      event.preventDefault();
      zoneEl.classList.remove('is-over');

      const { id, from } = dragging;
      const target = name === 'menu' ? menu : remaining;
      const source = from === 'menu' ? menu : remaining;

      const index = indexAtPoint(zoneEl, event.clientX, event.clientY);
      const existing = source.indexOf(id);
      if (existing !== -1) source.splice(existing, 1);
      // Removing from the same list shifts everything after it left by one.
      const insertAt = source === target && existing !== -1 && existing < index ? index - 1 : index;
      target.splice(Math.max(0, Math.min(insertAt, target.length)), 0, id);

      dragging = null;
      await commit();
    });
  }

  async function commit() {
    await ctx.updateSettings({ displacement: { menu, remaining } });
    menu = [...ctx.settings.displacement.menu];
    remaining = [...ctx.settings.displacement.remaining];
    render();
    ctx.rebuildMenu();
  }

  wireZone(menuZone, 'menu');
  wireZone(remainingZone, 'remaining');
  render();

  return { root: view.root };
}
