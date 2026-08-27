/**
 * The Add Bookmark popup.
 *
 * All seven facilities live in this single popup, as specified: name, category,
 * note, exact timestamp with chapter, remaining time and chapters, the subtitle
 * at that instant, and the final Cancel / Add Bookmark pair.
 *
 * The moment is captured *once*, when the popup opens. That is important: if we
 * read `currentTime` again at save time, a bookmark taken while the video kept
 * playing would land wherever the user happened to finish typing rather than
 * where they decided to press the button.
 */

import { modal, button, field, input, growingTextarea, el, keyValue, focusSoon } from '../components.js';
import { describeMoment, addBookmarkCategory, listBookmarkCategories, bookmarkCategoryName } from '../../../core/bookmarks.js';
import { chapterLabel } from '../../../core/chapters.js';
import { formatExact, formatCoarse } from '../../../core/time.js';

/**
 * Nested category picker for bookmark categories.
 * Resolves with a category id, or `null` for Unspecified / cancel.
 */
export function askBookmarkCategory(ctx, videoId) {
  return new Promise((resolve) => {
    const listEl = el('div.k-chips');
    const addRow = el('div.k-row');
    let adding = false;

    async function renderList() {
      const categories = await listBookmarkCategories(videoId);
      listEl.replaceChildren();
      if (categories.length === 0) {
        listEl.append(el('span.k-note', { text: 'No categories for this video yet.' }));
        return;
      }
      for (const category of categories) {
        listEl.append(el('button.k-chip', {
          text: category.name,
          attrs: { type: 'button' },
          on: { click: () => finish(category.id) },
        }));
      }
    }

    function renderAddRow() {
      addRow.replaceChildren();
      if (!adding) {
        addRow.append(button('+ Add Category', { variant: 'ghost', onClick: () => { adding = true; renderAddRow(); } }));
        return;
      }
      const nameInput = input({ placeholder: 'Category name', onEnter: (value) => commit(value) });
      addRow.append(
        nameInput,
        button('Add', { variant: 'primary', onClick: () => commit(nameInput.value) }),
        button('✕', { variant: 'icon ghost', onClick: () => { adding = false; renderAddRow(); } }),
      );
      focusSoon(nameInput);

      async function commit(value) {
        const category = await addBookmarkCategory(videoId, value);
        adding = false;
        renderAddRow();
        await renderList();
        if (category) finish(category.id);
      }
    }

    const { root } = modal({
      title: 'Bookmark category',
      onClose: () => finish(null),
      body: [addRow, el('div.k-divider'), listEl],
      foot: [button('Cancel', { variant: 'ghost', onClick: () => finish(null) })],
    });

    function finish(id) {
      ctx.closeModal(root);
      resolve(id ?? null);
    }

    renderAddRow();
    renderList();
    ctx.openModal(root);
  });
}

/**
 * Open the Add Bookmark popup.
 * Resolves with `{ name, categoryId, note, moment }` or `null` on cancel.
 */
export function askAddBookmark(ctx, { time }) {
  return new Promise((resolve) => {
    const moment = describeMoment({
      time,
      duration: ctx.video.duration,
      chapters: ctx.video.chapters,
      cues: ctx.transcript?.cues ?? [],
    });

    let categoryId = null;
    let categories = [];
    let noteVisible = false;

    const nameInput = input({ placeholder: `Bookmark ${(ctx.bookmarkSeq ?? 0) + 1}` });

    const categoryButton = button('Unspecified', {
      variant: 'ghost',
      onClick: async () => {
        const chosen = await askBookmarkCategory(ctx, ctx.videoId);
        categoryId = chosen;
        categories = await listBookmarkCategories(ctx.videoId);
        categoryButton.textContent = bookmarkCategoryName(categories, categoryId);
      },
    });

    const noteHolder = el('div.k-field');
    const noteButton = button('+ Add Note', {
      variant: 'ghost',
      onClick: () => {
        if (noteVisible) return;
        noteVisible = true;
        noteButton.remove();
        const textarea = growingTextarea({ placeholder: 'What is happening here?' });
        noteHolder.append(el('span.k-label', { text: 'Note' }), textarea);
        noteHolder.dataset.hasNote = 'true';
        focusSoon(textarea);
      },
    });
    noteHolder.append(noteButton);

    /** Facilities 4, 5 and 6: everything Kolveen knows without being told. */
    const details = keyValue([
      ['Timestamp', el('span.k-time', { text: formatExact(moment.time) })],
      ['Chapter', chapterLabel(ctx.video.chapters?.find((c) => c.index === moment.chapterIndex)) ?? 'No chapters'],
      ['Time remaining', moment.remainingTime === null ? null : el('span.k-time', { text: formatCoarse(moment.remainingTime) })],
      ['Chapters remaining', moment.remainingChapters === null ? null : String(moment.remainingChapters)],
      ['Subtitle', moment.subtitle || transcriptHint(ctx)],
    ]);

    const { root } = modal({
      title: 'Add Bookmark',
      onClose: () => finish(null),
      body: [
        field('Name (optional)', nameInput),
        field('Category', el('div.k-row', {}, categoryButton, el('span.k-note', { text: 'Categories are per video.' }))),
        noteHolder,
        el('div.k-divider'),
        details,
      ],
      foot: [
        button('Cancel', { variant: 'ghost', onClick: () => finish(null) }),
        button('Add Bookmark', { variant: 'primary', onClick: () => commit() }),
      ],
    });

    function commit() {
      const textarea = noteHolder.querySelector('textarea');
      finish({
        name: nameInput.value,
        categoryId,
        note: textarea?.value ?? '',
        moment,
      });
    }

    function finish(result) {
      ctx.closeModal(root);
      resolve(result);
    }

    ctx.openModal(root);
    focusSoon(nameInput);
  });
}

/** An honest message when there is no subtitle to show, rather than a blank. */
function transcriptHint(ctx) {
  const status = ctx.transcript?.status;
  if (status === 'ready') return 'No caption at this moment.';
  if (status === 'pending') return 'Transcript still downloading…';
  if (status === 'error') return 'Transcript unavailable — try Redownload in Settings.';
  return 'No transcript on this device yet.';
}
