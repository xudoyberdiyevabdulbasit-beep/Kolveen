/**
 * Settings → Other Workspaces.
 *
 * Browse every workspace by category, expand one to see everything Kolveen
 * knows about it, edit it, delete it, or travel to its video.
 *
 * The workspace the user is currently in is excluded — it is already the active
 * workspace, and its details live on the Settings panel itself.
 */

import {
  panel, modal, button, field, input, el, clear,
  expandable, keyValue, emptyState, confirmDialog, focusSoon,
} from '../components.js';
import {
  listWorkspaces, listCategories, addCategory, deleteWorkspace, updateWorkspace,
  categoryName, progressOf, chapterProgressOf, UNSPECIFIED,
} from '../../../core/workspaces.js';
import { countBookmarks } from '../../../core/bookmarks.js';
import { transcriptStatus } from '../../../core/transcript.js';
import { downloadTranscript } from '../../transcriptFetch.js';
import { formatCoarse, formatExact } from '../../../core/time.js';
import { askWorkspaceCategory } from '../panels/workspaceCreate.js';

export function otherWorkspacesPanel(ctx) {
  let selected = 'all';
  let categories = [];
  let workspaces = [];

  const categoryStrip = el('div.k-chips');
  const listEl = el('div.k-list');

  const view = panel({
    title: 'Other Workspaces',
    wide: true,
    onClose: () => ctx.closePanel(),
    flush: true,
    foot: [
      button('+ Add Category', { variant: 'ghost', onClick: promptNewCategory }),
      button('Cancel', { variant: 'ghost', onClick: () => ctx.closePanel() }),
    ],
  });

  const stripWrap = el('div', { style: { padding: '10px 12px', borderBottom: '1px solid var(--k-border)' } }, categoryStrip);
  view.body.append(stripWrap, listEl);

  async function refresh() {
    categories = await listCategories();
    const all = await listWorkspaces();
    workspaces = all.filter((w) => w.videoId !== ctx.videoId);
    renderStrip();
    renderList();
  }

  function renderStrip() {
    clear(categoryStrip);
    const options = [{ id: 'all', name: 'All Categories' }, UNSPECIFIED, ...categories];
    for (const option of options) {
      const chip = el('button.k-chip', {
        text: option.name,
        attrs: { type: 'button' },
        on: { click: () => { selected = option.id; renderList(); renderStrip(); } },
      });
      if (option.builtin) chip.classList.add('is-muted');
      if (selected === option.id) chip.classList.add('is-selected');
      categoryStrip.append(chip);
    }
  }

  function renderList() {
    clear(listEl);
    const visible = selected === 'all'
      ? workspaces
      : workspaces.filter((w) => (w.categoryId ?? null) === (selected ?? null));

    if (visible.length === 0) {
      listEl.append(emptyState(workspaces.length === 0
        ? 'This is your only workspace so far.'
        : 'No workspaces in this category.'));
      return;
    }
    for (const workspace of visible) listEl.append(workspaceRow(workspace));
  }

  /** Collapsed: purpose, title, expand, Edit, Delete. */
  function workspaceRow(workspace) {
    const main = el('div.k-item-main', {},
      el('strong', { text: workspace.purpose || '(no purpose)' }),
      el('div.k-note', { text: workspace.title || workspace.videoId }),
    );
    main.style.cursor = 'pointer';
    main.addEventListener('click', () => askOpen(workspace));

    const actions = el('div.k-item-actions', {},
      button('Edit', { variant: 'ghost', onClick: () => openEdit(workspace) }),
      button('Delete', { variant: 'ghost danger', onClick: () => askDelete(workspace) }),
    );

    return expandable({
      head: [main, actions],
      detail: () => [detailFor(workspace)],
    }).root;
  }

  /** Expanded: the eight pieces of workspace information. */
  function detailFor(workspace) {
    const progress = progressOf(workspace);
    const chapters = chapterProgressOf(workspace);

    const bar = el('div.k-progress', {}, el('i', { style: { width: `${progress.percent.toFixed(1)}%` } }));

    const pips = el('div.k-chapter-bar');
    for (const chapter of workspace.chapters ?? []) {
      const pip = el('span.k-chapter-pip', { attrs: { title: chapter.title } });
      if (chapters.completed.includes(chapter)) pip.classList.add('is-done');
      pips.append(pip);
    }

    const thumb = el('img.k-thumb', { attrs: { src: workspace.thumbnail, alt: '' } });
    thumb.addEventListener('error', () => { thumb.style.display = 'none'; });

    const transcriptEl = el('span', { text: 'checking…' });
    transcriptStatus(workspace.videoId).then((status) => {
      transcriptEl.textContent = {
        ready: 'On this device', pending: 'Downloading…', error: 'Error', none: 'Not on this device',
      }[status] ?? status;
    });

    const redownload = button('Redownload transcript', {
      variant: 'ghost',
      onClick: async () => {
        redownload.disabled = true;
        transcriptEl.textContent = 'Downloading…';
        const record = await downloadTranscript(workspace.videoId);
        await updateWorkspace(workspace.videoId, {
          transcript: { status: record.status, cueCount: record.cueCount, lang: record.lang, fetchedAt: record.fetchedAt, error: record.error },
        });
        transcriptEl.textContent = record.status === 'ready' ? `On this device — ${record.cueCount} captions` : `Error — ${record.error}`;
        redownload.disabled = false;
      },
    });

    const bookmarksEl = el('span', { text: String(workspace.bookmarkCount ?? 0) });
    countBookmarks(workspace.videoId).then((n) => { bookmarksEl.textContent = String(n); });

    return el('div.k-section', {},
      thumb,
      keyValue([
        ['Category', categoryName(categories, workspace.categoryId)],
        ['Purpose', workspace.purpose || '—'],
        ['Video', workspace.title || workspace.videoId],
        ['Bookmarks', bookmarksEl],
        ['Transcript', transcriptEl],
        ['Last entered', workspace.lastVisit?.at ? new Date(workspace.lastVisit.at).toLocaleString() : '—'],
        ['Left at', el('span.k-time', { text: formatExact(workspace.lastVisit?.time ?? 0) })],
        ['Completed', `${formatCoarse(progress.completed)} · ${progress.percent.toFixed(0)}%`],
        ['Remaining', formatCoarse(progress.remaining)],
        ['Progress', bar],
        ['Chapters', chapters.total === 0 ? 'No chapters' : `${chapters.completed.length} done, ${chapters.remaining.length} left`],
        ['', chapters.total === 0 ? null : pips],
      ]),
      el('div.k-row', {}, redownload),
    );
  }

  /** Pressing the workspace asks before navigating away from the current video. */
  function askOpen(workspace) {
    const thumb = el('img.k-thumb', { attrs: { src: workspace.thumbnail, alt: '' } });
    thumb.addEventListener('error', () => { thumb.style.display = 'none'; });

    const { root } = modal({
      title: workspace.purpose || 'Open workspace',
      onClose: () => ctx.closeModal(root),
      body: [
        el('div.k-video', {}, thumb, el('div.k-title', { text: workspace.title || workspace.videoId })),
        workspace.lastVisit?.time
          ? el('p.k-note', {}, 'You left this video at ', el('span.k-time', { text: formatExact(workspace.lastVisit.time) }), '.')
          : null,
      ],
      foot: [
        button('Cancel', { variant: 'ghost', onClick: () => ctx.closeModal(root) }),
        button('Go to Video', { variant: 'primary', onClick: () => ctx.goToWorkspace(workspace) }),
      ],
    });
    ctx.openModal(root);
  }

  function openEdit(workspace) {
    let categoryId = workspace.categoryId ?? null;
    const purposeInput = input({ value: workspace.purpose ?? '', placeholder: 'Purpose' });
    const categoryButton = button(categoryName(categories, categoryId), {
      variant: 'ghost',
      onClick: async () => {
        const chosen = await askWorkspaceCategory(ctx, { heading: 'Move to category' });
        categoryId = chosen;
        categories = await listCategories();
        categoryButton.textContent = categoryName(categories, categoryId);
      },
    });

    const { root } = modal({
      title: 'Edit workspace',
      onClose: () => ctx.closeModal(root),
      body: [
        field('Purpose name', purposeInput),
        field('Category', el('div.k-row', {}, categoryButton,
          button('Clear', { variant: 'ghost', onClick: () => { categoryId = null; categoryButton.textContent = UNSPECIFIED.name; } }))),
        el('p.k-note', { text: 'Clearing the category moves this workspace to Unspecified.' }),
      ],
      foot: [
        button('Cancel', { variant: 'ghost', onClick: () => ctx.closeModal(root) }),
        button('Save', { variant: 'primary', onClick: save }),
      ],
    });
    ctx.openModal(root);
    focusSoon(purposeInput);

    async function save() {
      await updateWorkspace(workspace.videoId, { purpose: purposeInput.value.trim(), categoryId });
      ctx.closeModal(root);
      refresh();
    }
  }

  function askDelete(workspace) {
    const dialog = confirmDialog({
      title: 'Delete workspace',
      message: `Are you sure you want to delete this workspace? Its bookmarks and its locally stored transcript will be removed too.`,
      onCancel: () => ctx.closeModal(dialog),
      onConfirm: async () => {
        await deleteWorkspace(workspace.videoId);
        ctx.closeModal(dialog);
        refresh();
      },
    });
    ctx.openModal(dialog);
  }

  async function promptNewCategory() {
    const nameInput = input({ placeholder: 'Category name', onEnter: (value) => commit(value) });
    const { root } = modal({
      title: 'Add workspace category',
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
      await addCategory(value);
      ctx.closeModal(root);
      refresh();
    }
  }

  refresh();
  return { root: view.root, refresh };
}
