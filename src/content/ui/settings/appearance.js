/**
 * Settings → Appearance.
 *
 * Purely visual: it changes how Kolveen's own menu, popups and panels look and
 * nothing about what they do. Kept separate from Functionalities for exactly
 * that reason.
 */

import { panel, el, clear } from '../components.js';

const THEMES = [
  ['light', 'Light', 'Always light, even over a dark player.'],
  ['dark', 'Dark', 'Always dark — closest to YouTube\'s player chrome.'],
  ['system', 'System', 'Follow your operating system.'],
];

export function appearancePanel(ctx) {
  const view = panel({ title: 'Appearance', onClose: () => ctx.closePanel() });
  const options = el('div.k-section');

  function render() {
    clear(options);
    const current = ctx.settings.appearance.theme;
    for (const [value, title, description] of THEMES) {
      const chip = el('button.k-chip', {
        text: title,
        attrs: { type: 'button', title: description },
        on: {
          click: async () => {
            await ctx.updateSettings({ appearance: { theme: value } });
            ctx.applyTheme();
            render();
          },
        },
      });
      if (current === value) chip.classList.add('is-selected');
      options.append(el('div.k-row', {}, chip, el('span.k-note', { text: description })));
    }
  }

  render();
  view.body.append(
    el('div.k-section', {}, el('h3', { text: 'Theme' }), options),
    el('div.k-note', { text: 'Applies to every Kolveen surface: the menu, popups, dropdowns, Search, Jump, Bookmarks, Workspaces and Settings.' }),
  );

  return { root: view.root };
}
