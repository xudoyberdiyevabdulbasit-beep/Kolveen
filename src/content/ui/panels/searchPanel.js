/**
 * The Search panel.
 *
 * Nothing is shown until the user types; then results appear beneath the input
 * and update live. Each result carries its chronological number, the full
 * caption with the match highlighted, the exact timestamp and — when the video
 * has chapters — the chapter it falls in.
 *
 * Results are materialised lazily in batches. A one-letter query against a
 * ten-hour transcript legitimately matches thousands of captions, and building
 * thousands of rows on every keystroke would make typing feel like wading
 * through treacle. The header always reports the *true* total.
 */

import { panel, button, input, el, clear, emptyState } from '../components.js';
import { searchTranscript, highlightSegments, MODE } from '../../../core/search.js';
import { formatExact } from '../../../core/time.js';
import { checkQuota, recordSearch } from '../../../core/entitlements.js';

const DEBOUNCE_MS = 120;
const PAGE_SIZE = 40;

export function searchPanel(ctx) {
  let timer = null;
  let current = { results: [], total: 0 };
  let shown = 0;
  /** The Free plan counts one search per panel session, not per keystroke. */
  let counted = false;
  let quotaBlocked = false;

  const countEl = el('span.k-inline-count');
  const resultsEl = el('div.k-list');
  const footerEl = el('div', { style: { padding: '0' } });

  const queryInput = input({
    placeholder: ctx.settings.functionalities.perfectSearch ? 'Perfect Search — exact match' : 'Search the transcript…',
    onInput: (value) => schedule(value),
  });

  const view = panel({
    title: 'Search',
    wide: true,
    onClose: () => ctx.closePanel(),
    flush: true,
  });
  view.head.insertBefore(countEl, view.head.lastChild);

  const inputWrap = el('div', { style: { padding: '10px 12px', borderBottom: '1px solid var(--k-border)' } },
    queryInput,
    modeHint(ctx),
  );
  view.body.append(inputWrap, resultsEl, footerEl);

  function schedule(value) {
    clearTimeout(timer);
    timer = setTimeout(() => run(value), DEBOUNCE_MS);
  }

  async function run(value) {
    if (!value.trim()) {
      countEl.textContent = '';
      clear(resultsEl);
      clear(footerEl);
      return;
    }

    if (!counted) {
      const quota = await checkQuota('search');
      if (!quota.allowed) {
        quotaBlocked = true;
        countEl.textContent = '';
        clear(resultsEl);
        resultsEl.append(emptyState(quota.reason));
        return;
      }
      counted = true;
      await recordSearch();
    }
    if (quotaBlocked) return;

    const cues = ctx.transcript?.cues ?? [];
    if (cues.length === 0) {
      clear(resultsEl);
      resultsEl.append(emptyState(transcriptMessage(ctx)));
      countEl.textContent = '';
      return;
    }

    current = searchTranscript(cues, value, {
      mode: ctx.settings.functionalities.perfectSearch ? MODE.perfect : MODE.normal,
      chapters: ctx.video.chapters ?? [],
      limit: 2000,
    });
    countEl.textContent = current.total === 1 ? '1 result' : `${current.total} results`;
    shown = 0;
    clear(resultsEl);
    clear(footerEl);
    if (current.total === 0) {
      resultsEl.append(emptyState('No matches in this transcript.'));
      return;
    }
    appendPage();
  }

  function appendPage() {
    const slice = current.results.slice(shown, shown + PAGE_SIZE);
    for (const result of slice) resultsEl.append(resultRow(result));
    shown += slice.length;
    clear(footerEl);
    if (shown < current.results.length) {
      footerEl.append(button(`Show ${Math.min(PAGE_SIZE, current.results.length - shown)} more`, {
        variant: 'ghost',
        onClick: appendPage,
      }));
      footerEl.style.padding = '8px 12px';
    } else if (current.truncated) {
      footerEl.append(el('div.k-empty', { text: 'Narrow the search to see the remaining matches.' }));
    }
  }

  function resultRow(result) {
    const caption = el('div.k-item-text');
    for (const segment of highlightSegments(result.text, result.ranges)) {
      caption.append(segment.match ? el('span.k-match', { text: segment.text }) : document.createTextNode(segment.text));
    }

    const row = el('button.k-item', {
      attrs: { type: 'button' },
      on: {
        click: () => ctx.navigateTo(result.start, { pause: ctx.settings.behaviour.pauseAfterSearch }),
      },
    },
      el('span.k-item-num', { text: String(result.number) }),
      el('div.k-item-main', {},
        caption,
        el('div.k-item-meta', {},
          el('span.k-time', { text: formatExact(result.start) }),
          result.chapter?.title ? el('span', { text: result.chapter.title }) : null,
        ),
      ),
    );
    return row;
  }

  function refreshMode() {
    queryInput.placeholder = ctx.settings.functionalities.perfectSearch
      ? 'Perfect Search — exact match'
      : 'Search the transcript…';
    clear(inputWrap);
    inputWrap.append(queryInput, modeHint(ctx));
    if (queryInput.value.trim()) run(queryInput.value);
  }

  setTimeout(() => queryInput.focus({ preventScroll: true }), 30);
  return { root: view.root, refreshMode, focus: () => queryInput.focus() };
}

function modeHint(ctx) {
  const perfect = ctx.settings.functionalities.perfectSearch;
  return el('div.k-note', {
    text: perfect
      ? 'Case, spaces and punctuation all matter, and partial words are not matched.'
      : 'Case, spaces and punctuation are ignored; partial words match.',
    style: { marginTop: '6px' },
  });
}

function transcriptMessage(ctx) {
  const status = ctx.transcript?.status;
  if (status === 'pending') return 'The transcript is still downloading. Search will work in a moment.';
  if (status === 'error') return `Transcript unavailable: ${ctx.transcript.error ?? 'unknown error'}. Try Settings → Redownload transcript.`;
  return 'No transcript on this device for this video yet. Try Settings → Redownload transcript.';
}
