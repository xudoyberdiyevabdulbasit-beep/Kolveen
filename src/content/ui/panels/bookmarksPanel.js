/**
 * The Bookmarks panel: browse, filter, expand, edit, delete and jump.
 *
 * The category strip at the top is `Add Category | All Categories | Unspecified |
 * …user categories`, scrollable so a video with thirty categories does not
 * produce a panel taller than the screen.
 */

import {
  panel, modal, button, field, input, growingTextarea, el, clear,
  expandable, keyValue, emptyState, confirmDialog, focusSoon,
} from '../components.js';
import {
  listBookmarks, listBookmarkCategories, addBookmarkCategory,
  deleteBookmark, updateBookmark, bookmarkCategoryName,
} from '../../../core/bookmarks.js';
import { chapterLabel } from '../../../core/chapters.js';
import { formatExact, formatCoarse } from '../../../core/time.js';
import { askBookmarkCategory } from './addBookmark.js';

export function bookmarksPanel(ctx) {
  let selected = 'all';
  let categories = [];

  const categoryStrip = el('div.k-chips');
  const listEl = el('div.k-list');
  const countEl = el('span.k-inline-count');

  const view = panel({
    title: 'Bookmarks',
    onClose: () => ctx.closePanel(),
    flush: true,
    body: [],
  });

  // Category strip sits above the scrolling list, not inside it.
  view.head.insertBefore(countEl, view.head.lastChild);
  const stripWrap = el('div', { style: { padding: '10px 12px', borderBottom: '1px solid var(--k-border)' } }, categoryStrip);
  view.body.append(stripWrap, listEl);

  async function refresh() {
    categories = await listBookmarkCategories(ctx.videoId);
    const items = await listBookmarks(ctx.videoId, { categoryId: selected === 'all' ? 'all' : selected });
    const total = await listBookmarks(ctx.videoId);
    countEl.textContent = `${total.length}`;
    renderStrip();
    renderList(items);
  }

  function renderStrip() {
    clear(categoryStrip);
    categoryStrip.append(el('button.k-chip', {
      text: '+ Add Category',
      attrs: { type: 'button' },
      on: { click: promptNewCategory },
    }));
    for (const option of [{ id: 'all', name: 'All Categories' }, { id: null, name: 'Unspecified', builtin: true }, ...categories]) {
      const chip = el('button.k-chip', {
        text: option.name,
        attrs: { type: 'button' },
        on: { click: () => { selected = option.id; refresh(); } },
      });
      if (option.builtin) chip.classList.add('is-muted');
      if (selected === option.id) chip.classList.add('is-selected');
      categoryStrip.append(chip);
    }
  }

  function renderList(items) {
    clear(listEl);
    if (items.length === 0) {
      listEl.append(emptyState(selected === 'all'
        ? 'No bookmarks yet. Press Add Bookmark to save this moment.'
        : 'No bookmarks in this category.'));
      return;
    }
    for (const bookmark of items) listEl.append(bookmarkRow(bookmark));
  }

  function bookmarkRow(bookmark) {
    const chapterText = bookmark.chapterName
      ? `${bookmark.chapterName}`
      : bookmark.chapterIndex ? `Chapter ${bookmark.chapterIndex}` : null;

    const main = el('div.k-item-main', {},
      el('strong', { text: bookmark.name }),
      el('div.k-item-meta', {},
        el('span.k-time', { text: formatExact(bookmark.time) }),
        chapterText ? el('span', { text: chapterText }) : null,
      ),
      bookmark.subtitle ? el('div.k-item-text.k-note', { text: bookmark.subtitle }) : null,
    );

    // Clicking the row jumps; the action buttons must not also jump.
    main.style.cursor = 'pointer';
    main.addEventListener('click', () => ctx.navigateTo(bookmark.time, { pause: ctx.settings.behaviour.pauseAfterBookmark }));

    const actions = el('div.k-item-actions', {},
      button('Edit', { variant: 'ghost', onClick: () => openEdit(bookmark) }),
      button('Delete', { variant: 'ghost danger', onClick: () => askDelete(bookmark) }),
    );

    const row = expandable({
      head: [main, actions],
      detail: () => [detailFor(bookmark)],
    });
    return row.root;
  }

  function detailFor(bookmark) {
    return keyValue([
      ['Exact timestamp', el('span.k-time', { text: formatExact(bookmark.time) })],
      ['Chapter', chapterLabel({ index: bookmark.chapterIndex, title: bookmark.chapterName }) ?? 'No chapters'],
      ['Category', bookmarkCategoryName(categories, bookmark.categoryId)],
      ['Time remaining', bookmark.remainingTime === null || bookmark.remainingTime === undefined
        ? null : el('span.k-time', { text: formatCoarse(bookmark.remainingTime) })],
      ['Chapters remaining', bookmark.remainingChapters === null || bookmark.remainingChapters === undefined
        ? null : String(bookmark.remainingChapters)],
      ['Subtitle', bookmark.subtitle || '—'],
      ['Note', bookmark.note || '—'],
      ['Created', new Date(bookmark.createdAt).toLocaleString()],
    ]);
  }

  async function promptNewCategory() {
    const nameInput = input({ placeholder: 'Category name', onEnter: (value) => commit(value) });
    const { root } = modal({
      title: 'Add bookmark category',
      onClose: () => ctx.closeModal(root),
      body: [field('Name', nameInput)],
      foot: [
        button('Cancel', { variant: 'ghost', onClick: () => ctx.closeModal(root) }),
        button('Add', { variant: 'primary', onClick: () => commit(nameInput.value) }),
      ],
    });
    ctx.openModal(root);
    focusSoon(nameInput);

    async function commit(value) {
      await addBookmarkCategory(ctx.videoId, value);
      ctx.closeModal(root);
      refresh();
    }
  }

  /** Editing changes the user's own fields; the captured moment stays put. */
  function openEdit(bookmark) {
    let categoryId = bookmark.categoryId ?? null;
    const nameInput = input({ value: bookmark.name });
    const noteInput = growingTextarea({ value: bookmark.note ?? '' });
    const categoryButton = button(bookmarkCategoryName(categories, categoryId), {
      variant: 'ghost',
      onClick: async () => {
        categoryId = await askBookmarkCategory(ctx, ctx.videoId);
        categories = await listBookmarkCategories(ctx.videoId);
        categoryButton.textContent = bookmarkCategoryName(categories, categoryId);
      },
    });

    const { root } = modal({
      title: 'Edit bookmark',
      onClose: () => ctx.closeModal(root),
      body: [
        field('Name', nameInput),
        field('Category', categoryButton),
        field('Note', noteInput),
        el('p.k-note', { text: `Saved at ${formatExact(bookmark.time)} — the moment itself cannot be edited.` }),
      ],
      foot: [
        button('Cancel', { variant: 'ghost', onClick: () => ctx.closeModal(root) }),
        button('Save', { variant: 'primary', onClick: save }),
      ],
    });
    ctx.openModal(root);
    focusSoon(nameInput);

    async function save() {
      await updateBookmark(ctx.videoId, bookmark.id, {
        name: nameInput.value.trim() || bookmark.name,
        note: noteInput.value.trim(),
        categoryId,
      });
      ctx.closeModal(root);
      refresh();
    }
  }

  function askDelete(bookmark) {
    const dialog = confirmDialog({
      title: 'Delete bookmark',
      message: `Are you sure you want to delete "${bookmark.name}"?`,
      onCancel: () => ctx.closeModal(dialog),
      onConfirm: async () => {
        const remaining = await deleteBookmark(ctx.videoId, bookmark.id);
        await ctx.setBookmarkCount(remaining);
        ctx.closeModal(dialog);
        refresh();
      },
    });
    ctx.openModal(dialog);
  }

  refresh();
  return { root: view.root, refresh };
}
