/**
 * Settings → Remaining Functions.
 *
 * These are real Kolveen functions that simply are not in the menu right now.
 * They stay reachable here, and Displacement can promote any of them into the
 * menu. Each one behaves identically whether it is used from here or from the
 * menu — the code that performs the action lives on the controller, and both
 * surfaces call it.
 */

import { panel, modal, button, field, input, el, keyValue, focusSoon } from '../components.js';
import { formatExact } from '../../../core/time.js';
import { chapterAt } from '../../../core/chapters.js';
import { isPremium } from '../../../core/entitlements.js';

export function remainingFunctionsPanel(ctx) {
  const view = panel({ title: 'Remaining Functions', onClose: () => ctx.closePanel() });

  const lastWatched = ctx.workspace?.lastWatched ?? 0;
  const chapter = chapterAt(ctx.video.chapters, lastWatched);

  view.body.append(
    el('div.k-section', {},
      el('h3', { text: 'Last Watched' }),
      keyValue([
        ['Furthest point', el('span.k-time', { text: formatExact(lastWatched) })],
        ['Chapter', chapter?.title ?? null],
      ]),
      el('div.k-row', {}, button('Go to Last Watched', {
        variant: 'primary',
        disabled: lastWatched <= 0,
        onClick: () => ctx.goToLastWatched(),
      })),
      el('div.k-note', { text: 'This is the furthest you have reached, not where you are now — jumping backwards does not lower it.' }),
    ),
    el('div.k-divider'),
    repeatSection(ctx),
    el('div.k-divider'),
    quickHistorySection(ctx),
  );

  return { root: view.root };
}

function repeatSection(ctx) {
  const section = el('div.k-section');
  const countButton = button('Number', { variant: 'ghost', onClick: () => openRepeatDialog(ctx, render) });

  function render() {
    section.replaceChildren();
    const repeat = ctx.settings.repeat;
    const label = !repeat.enabled ? 'Off' : repeat.mode === 'infinite' ? 'Infinite loop' : `${repeat.count} times`;
    countButton.textContent = repeat.enabled && repeat.mode === 'count' ? `${repeat.count} times` : 'Number';

    section.append(
      el('h3', {}, 'Repeat Video', el('span.k-badge', { text: 'Premium' })),
      keyValue([['Currently', label]]),
      el('div.k-row', {},
        button(repeat.enabled ? 'Turn off' : 'Turn on', {
          variant: repeat.enabled ? 'ghost' : 'primary',
          onClick: async () => {
            if (!(await ctx.requirePremium('Repeat Video'))) return;
            await ctx.updateSettings({ repeat: { enabled: !repeat.enabled } });
            ctx.applyRepeat();
            render();
          },
        }),
        countButton,
        button('Infinite Loop', {
          variant: 'ghost',
          onClick: async () => {
            if (!(await ctx.requirePremium('Repeat Video'))) return;
            await ctx.updateSettings({ repeat: { enabled: true, mode: 'infinite' } });
            ctx.applyRepeat();
            render();
          },
        }),
      ),
    );
  }

  render();
  return section;
}

/** The repetition popup: a count, Add, and Infinite Loop. */
export function openRepeatDialog(ctx, onDone) {
  const countInput = input({
    type: 'text',
    placeholder: 'How many times?',
    value: ctx.settings.repeat.mode === 'count' ? String(ctx.settings.repeat.count) : '',
    onEnter: () => commit(),
  });

  const { root } = modal({
    title: 'Repeat this video',
    onClose: () => ctx.closeModal(root),
    body: [field('Number of repeats', countInput)],
    foot: [
      button('Infinite Loop', { variant: 'ghost', onClick: infinite }),
      button('Add', { variant: 'primary', onClick: commit }),
    ],
    splitFoot: true,
  });
  ctx.openModal(root);
  focusSoon(countInput);

  async function commit() {
    if (!(await ctx.requirePremium('Repeat Video'))) { ctx.closeModal(root); return; }
    const count = Math.max(1, Math.floor(Number.parseFloat(countInput.value) || 0));
    if (!Number.isFinite(count) || count < 1) return;
    await ctx.updateSettings({ repeat: { enabled: true, mode: 'count', count } });
    ctx.applyRepeat();
    ctx.closeModal(root);
    onDone?.();
  }

  async function infinite() {
    if (!(await ctx.requirePremium('Repeat Video'))) { ctx.closeModal(root); return; }
    await ctx.updateSettings({ repeat: { enabled: true, mode: 'infinite' } });
    ctx.applyRepeat();
    ctx.closeModal(root);
    onDone?.();
  }
}

function quickHistorySection(ctx) {
  const note = el('div.k-note', { text: 'Opens Google\'s own YouTube History controls in a new tab, where watch history can be paused or resumed.' });
  const action = button('Quick History', {
    variant: 'primary',
    onClick: () => ctx.openQuickHistory(),
  });
  isPremium().then((premium) => { action.disabled = !premium; });

  return el('div.k-section', {},
    el('h3', {}, 'Quick History', el('span.k-badge', { text: 'Premium' })),
    el('div.k-row', {}, action),
    note,
  );
}
