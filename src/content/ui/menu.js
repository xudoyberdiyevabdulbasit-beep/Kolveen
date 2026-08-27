/**
 * The Kolveen menu: the strip of controls that slides out of the K button.
 *
 * The menu is rebuilt from the user's Displacement order every time that order
 * changes, so there is exactly one source of truth for what appears here.
 *
 * On direction: the K button sits in the player's top-right corner, and the
 * specified order puts K *last* — so the strip grows leftwards from it, which is
 * also the only direction with room. The animation still emanates from the K
 * button (the menu's transform origin is its right edge), so it reads as sliding
 * out of K rather than appearing from nowhere.
 */

import { el, clear } from './dom.js';
import { button, switchControl } from './components.js';
import { FUNCTIONS } from '../../core/settings.js';
import { formatExact } from '../../core/time.js';

export class Menu {
  constructor(ctx, host) {
    this.ctx = ctx;
    this.host = host;
    this.open = false;

    this.strip = el('div.k-menu');
    this.logo = el('button.k-logo', {
      text: 'K',
      attrs: { type: 'button', 'aria-label': 'Kolveen', title: 'Kolveen' },
      on: { click: () => ctx.onLogoClick() },
    });

    host.bar.append(this.strip, this.logo);
  }

  setOpen(open) {
    this.open = Boolean(open);
    this.strip.classList.toggle('is-open', this.open);
    this.logo.classList.toggle('is-open', this.open);
    if (this.open) this.rebuild();
  }

  /** Rebuild from the current Displacement order. */
  rebuild() {
    const { ctx } = this;
    clear(this.strip);
    for (const id of ctx.settings.displacement.menu) {
      const node = this.#build(id);
      if (node) this.strip.append(node);
    }
  }

  #build(id) {
    const ctx = this.ctx;
    switch (id) {
      case 'nav':
        return this.#navGroup();

      case 'search':
        return button('Search', { onClick: () => ctx.openNamedPanel('search') });

      case 'jump':
        return button('Jump', { onClick: () => ctx.openNamedPanel('jump') });

      case 'bookmarks': {
        const label = ctx.workspace?.bookmarkCount ? `Bookmarks (${ctx.workspace.bookmarkCount})` : 'Bookmarks';
        return button(label, { onClick: () => ctx.openNamedPanel('bookmarks') });
      }

      case 'addBookmark':
        return button('Add Bookmark', { onClick: () => ctx.addBookmarkFlow() });

      case 'settings':
        return button('Settings', { onClick: () => ctx.openNamedPanel('settings') });

      case 'lastWatched': {
        const furthest = ctx.workspace?.lastWatched ?? 0;
        return button(`Last Watched: ${formatExact(furthest)}`, {
          disabled: furthest <= 0,
          onClick: () => ctx.goToLastWatched(),
        });
      }

      case 'perfectSearch': {
        const wrap = el('div.k-row');
        const toggle = switchControl({
          checked: ctx.settings.functionalities.perfectSearch,
          label: 'Perfect Search',
          onChange: async (value) => {
            if (value && !(await ctx.requirePremium('Perfect Search'))) {
              toggle.setAttribute('aria-checked', 'false');
              return;
            }
            await ctx.updateSettings({ functionalities: { perfectSearch: value } });
            ctx.refreshSearchMode?.();
          },
        });
        wrap.append(el('span', { text: 'Perfect Search' }), toggle);
        return wrap;
      }

      case 'quickHistory':
        return button('Quick History', { onClick: () => ctx.openQuickHistory() });

      case 'repeatVideo': {
        const repeat = ctx.settings.repeat;
        const label = repeat.enabled && repeat.mode === 'count' ? `${repeat.count} times` : 'Number';
        const wrap = el('div.k-row');
        const countButton = button(label, { variant: 'ghost', onClick: () => ctx.openRepeatDialog() });
        if (repeat.enabled) countButton.classList.add('is-active');
        wrap.append(el('span', { text: 'Repeat' }), countButton);
        return wrap;
      }

      default:
        return FUNCTIONS[id] ? button(FUNCTIONS[id].label, {}) : null;
    }
  }

  #navGroup() {
    const ctx = this.ctx;
    this.backButton = button('←', {
      variant: 'icon',
      title: 'Back to the previous position',
      disabled: !ctx.history.canGoBack,
      onClick: () => ctx.goBack(),
    });
    this.forwardButton = button('→', {
      variant: 'icon',
      title: 'Forward again',
      disabled: !ctx.history.canGoForward,
      onClick: () => ctx.goForward(),
    });
    return el('div.k-nav-group', {}, this.backButton, this.forwardButton);
  }

  /** Cheap update after a navigation, without rebuilding the whole strip. */
  refreshNav() {
    if (this.backButton) this.backButton.disabled = !this.ctx.history.canGoBack;
    if (this.forwardButton) this.forwardButton.disabled = !this.ctx.history.canGoForward;
  }
}
