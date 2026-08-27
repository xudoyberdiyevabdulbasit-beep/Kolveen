/**
 * Settings → Functionalities: how Kolveen's existing features behave.
 *
 * This is where Perfect Search, the Jump time measurements, Insta Bookmark and
 * the three pause-after-jump behaviours live. Appearance is deliberately a
 * separate section — this one changes what Kolveen *does*, not how it looks.
 */

import { panel, toggleRow, button, el, clear } from '../components.js';
import { UNIT_ORDER, unitsForDuration } from '../../../core/time.js';
import { isPremium } from '../../../core/entitlements.js';

const UNIT_LABELS = { d: 'd', h: 'h', m: 'm', s: 's' };

export function functionalitiesPanel(ctx) {
  const view = panel({
    title: 'Functionalities',
    onClose: () => ctx.closePanel(),
  });

  const unitsRow = el('div.k-row.is-wrap');
  const body = view.body;

  build();

  async function build() {
    const premium = await isPremium();
    clear(body);

    body.append(
      el('div.k-section', {},
        el('h3', { text: 'Search' }),
        toggleRow({
          title: 'Perfect Search',
          description: premium
            ? 'Match the transcript exactly: case, spaces, punctuation and whole words.'
            : 'Premium only. Normal search stays forgiving about case, spaces and punctuation.',
          checked: ctx.settings.functionalities.perfectSearch && premium,
          disabled: !premium,
          premium: true,
          onChange: (value) => ctx.updateSettings({ functionalities: { perfectSearch: value } }),
        }),
        toggleRow({
          title: 'Pause after a search jump',
          description: 'Off by default — search results keep the video playing.',
          checked: ctx.settings.behaviour.pauseAfterSearch,
          onChange: (value) => ctx.updateSettings({ behaviour: { pauseAfterSearch: value } }),
        }),
      ),
      el('div.k-divider'),
      el('div.k-section', {},
        el('h3', { text: 'Jump time measurements' }),
        el('div.k-note', { text: 'Green units appear in Jump. By default Kolveen picks them from the video\'s length; tap to pin one on or off.' }),
        unitsRow,
        toggleRow({
          title: 'Pause after Jump',
          description: 'On by default.',
          checked: ctx.settings.behaviour.pauseAfterJump,
          onChange: (value) => ctx.updateSettings({ behaviour: { pauseAfterJump: value } }),
        }),
      ),
      el('div.k-divider'),
      el('div.k-section', {},
        el('h3', { text: 'Bookmarks' }),
        toggleRow({
          title: 'Insta Bookmark',
          description: 'Add Bookmark saves the current moment immediately — no name, no note, no category. It lands in Unspecified.',
          checked: ctx.settings.functionalities.instaBookmark,
          onChange: (value) => ctx.updateSettings({ functionalities: { instaBookmark: value } }),
        }),
        toggleRow({
          title: 'Pause after opening a bookmark',
          description: 'On by default — you usually want to look at the moment you saved.',
          checked: ctx.settings.behaviour.pauseAfterBookmark,
          onChange: (value) => ctx.updateSettings({ behaviour: { pauseAfterBookmark: value } }),
        }),
      ),
    );

    renderUnits();
  }

  /**
   * The unit pills. A pill is green when the unit will appear in Jump, which is
   * either because the duration implies it or because the user pinned it on.
   */
  function renderUnits() {
    clear(unitsRow);
    const auto = unitsForDuration(ctx.video.duration);
    const overrides = ctx.settings.functionalities.jumpUnitOverrides ?? {};

    for (const unit of UNIT_ORDER) {
      const override = overrides[unit];
      const on = override === true ? true : override === false ? false : auto.includes(unit);
      const pill = el('button.k-unit-pill', {
        text: UNIT_LABELS[unit],
        attrs: { type: 'button', title: on ? `${unit} is shown in Jump` : `${unit} is hidden` },
        on: {
          click: async () => {
            // Toggling writes an explicit override, so the choice survives the
            // duration-based default disagreeing with it.
            await ctx.updateSettings({ functionalities: { jumpUnitOverrides: { [unit]: !on } } });
            renderUnits();
            ctx.refreshJumpUnits?.();
          },
        },
      });
      if (on) pill.classList.add('is-on');
      unitsRow.append(pill);
    }

    unitsRow.append(button('Reset to automatic', {
      variant: 'ghost',
      onClick: async () => {
        await ctx.updateSettings({ functionalities: { jumpUnitOverrides: { d: null, h: null, m: null, s: null } } });
        renderUnits();
        ctx.refreshJumpUnits?.();
      },
    }));
  }

  return { root: view.root };
}
