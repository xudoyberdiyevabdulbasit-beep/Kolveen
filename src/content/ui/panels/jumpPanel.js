/**
 * The Jump panel.
 *
 * Layout, left to right: the direction button, the time inputs, then Jump —
 * exactly as specified. The inputs shown depend on the video's duration
 * (a ten-hour video gets `h m s`, a 40-second clip gets just `s`), and the
 * Functionalities setting can pin any unit on or off regardless.
 *
 * A live preview under the inputs shows where the jump will land. That is worth
 * having because the direction modes are genuinely different — `1:00:00` means
 * four different destinations depending on which arrow is showing — and because
 * clamping is silent: it is much better to see "→ 7:00:00 (end of video)" than
 * to press Jump and wonder why nothing moved.
 */

import { panel, button, input, el, clear } from '../components.js';
import { DIRECTION_META, nextDirection, resolveJump, visibleUnits } from '../../../core/jump.js';
import { formatExact, smartTimeToSeconds } from '../../../core/time.js';

export function jumpPanel(ctx) {
  let direction = 'absolute';
  const values = { d: '', h: '', m: '', s: '' };

  const unitsWrap = el('div.k-jump-units');
  const previewEl = el('div.k-note');

  const directionButton = button(DIRECTION_META[direction].emoji, {
    variant: 'ghost icon',
    title: DIRECTION_META[direction].label,
    onClick: () => {
      direction = nextDirection(direction);
      directionButton.textContent = DIRECTION_META[direction].emoji;
      directionButton.title = DIRECTION_META[direction].label;
      updatePreview();
    },
  });
  directionButton.classList.add('k-dir');

  const jumpButton = button('Jump', { variant: 'primary', onClick: performJump });

  function renderUnits() {
    clear(unitsWrap);
    const units = visibleUnits(ctx.video.duration, ctx.settings.functionalities.jumpUnitOverrides);
    for (const unit of units) {
      const box = input({
        placeholder: unit,
        value: values[unit],
        onInput: (value) => { values[unit] = value; updatePreview(); },
        onEnter: performJump,
      });
      unitsWrap.append(el('div.k-jump-unit', {}, box));
    }
    if (units.length === 0) {
      unitsWrap.append(el('span.k-note', { text: 'All time units are hidden — enable one in Settings → Functionalities.' }));
    }
    updatePreview();
  }

  function target() {
    const amount = smartTimeToSeconds(values);
    if (amount === null) return null;
    return resolveJump({ direction, amount, current: ctx.player.currentTime, duration: ctx.video.duration });
  }

  function updatePreview() {
    const destination = target();
    if (destination === null) {
      previewEl.textContent = DIRECTION_META[direction].label;
      previewEl.classList.remove('is-good');
      jumpButton.disabled = true;
      return;
    }
    jumpButton.disabled = false;
    const atEnd = ctx.video.duration > 0 && destination >= ctx.video.duration - 0.001;
    const atStart = destination <= 0.001;
    const suffix = atEnd ? ' (end of video)' : atStart ? ' (start of video)' : '';
    previewEl.textContent = `${DIRECTION_META[direction].label} → ${formatExact(destination)}${suffix}`;
    previewEl.classList.add('is-good');
  }

  function performJump() {
    const destination = target();
    if (destination === null) return;
    ctx.navigateTo(destination, { pause: ctx.settings.behaviour.pauseAfterJump });
  }

  const view = panel({
    title: 'Jump',
    onClose: () => ctx.closePanel(),
    body: [
      el('div.k-jump-row', {}, directionButton, unitsWrap, jumpButton),
      previewEl,
      el('div.k-divider'),
      el('div.k-note', { text: 'Values need not stay in range: 123 in the minutes box means 2h 3m, and decimals are kept.' }),
      el('div.k-note', {}, el('span.k-time', { text: `Now ${formatExact(ctx.player.currentTime)}` }),
        ctx.video.duration ? ` of ${formatExact(ctx.video.duration)}` : ''),
    ],
  });

  renderUnits();
  return { root: view.root, refreshUnits: renderUnits };
}
