/**
 * Workspace creation: the two popups a user sees the first time they press K on
 * a video.
 *
 * The two Cancel buttons mean deliberately different things, and getting this
 * right matters:
 *
 *   Popup 1 (Add a Workspace?) — Cancel means *do not create this workspace*.
 *   Popup 2 (Choose a category) — Cancel means *create it, but leave it
 *                                 uncategorised*, i.e. `Unspecified`.
 *
 * Transcript downloading starts the moment Add is pressed on the first popup,
 * so the (possibly slow) network fetch overlaps with the user picking a
 * category rather than queueing behind it.
 */

import { modal, button, field, input, el, emptyState, focusSoon } from '../components.js';
import { addCategory, listCategories } from '../../../core/workspaces.js';

/**
 * Step 1 — "Do you want to add a Workspace?"
 * Resolves with `{ purpose }` on Add, or `null` on Cancel.
 */
export function askCreateWorkspace(ctx, { video }) {
  return new Promise((resolve) => {
    let purpose = '';

    const purposeInput = input({
      placeholder: 'e.g. Learning C++, Researching Spider-Man',
      onInput: (value) => { purpose = value; },
      onEnter: () => finish({ purpose }),
    });

    const thumb = el('img.k-thumb', { attrs: { src: video.thumbnail, alt: '' } });
    thumb.addEventListener('error', () => { thumb.style.display = 'none'; });

    const { root } = modal({
      title: 'Do you want to add a Workspace?',
      onClose: () => finish(null),
      body: [
        el('div.k-video', {}, thumb, el('div.k-title', { text: video.title })),
        field('Purpose (optional)', purposeInput),
        el('p.k-note', { text: 'The purpose is just for you — it helps you remember why this video mattered.' }),
      ],
      foot: [
        button('Cancel', { variant: 'ghost', onClick: () => finish(null) }),
        button('Add', { variant: 'primary', onClick: () => finish({ purpose }) }),
      ],
    });

    function finish(result) {
      ctx.closeModal(root);
      resolve(result);
    }

    ctx.openModal(root);
    focusSoon(purposeInput);
  });
}

/**
 * Step 2 — pick a category for a workspace.
 *
 * `Unspecified` is *not* offered here: it is the fallback for a workspace with
 * no category, not something a user chooses. Cancelling resolves with `null`,
 * which the caller stores as `categoryId: null` — i.e. Unspecified.
 */
export function askWorkspaceCategory(ctx, { heading = 'Choose a category' } = {}) {
  return new Promise((resolve) => {
    const listEl = el('div.k-chips');
    const newCategoryRow = el('div.k-row');
    let addingCategory = false;

    async function renderCategories() {
      const categories = await listCategories();
      listEl.replaceChildren();
      if (categories.length === 0) {
        listEl.append(el('span.k-note', { text: 'No categories yet. Add one above, or cancel to leave this workspace in Unspecified.' }));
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
      newCategoryRow.replaceChildren();
      if (!addingCategory) {
        newCategoryRow.append(button('+ Add Category', {
          variant: 'ghost',
          onClick: () => { addingCategory = true; renderAddRow(); },
        }));
        return;
      }
      const nameInput = input({
        placeholder: 'Category name',
        onEnter: (value) => commit(value),
      });
      newCategoryRow.append(
        nameInput,
        button('Add', { variant: 'primary', onClick: () => commit(nameInput.value) }),
        button('✕', { variant: 'icon ghost', onClick: () => { addingCategory = false; renderAddRow(); } }),
      );
      focusSoon(nameInput);

      async function commit(value) {
        const category = await addCategory(value);
        addingCategory = false;
        renderAddRow();
        await renderCategories();
        if (category) finish(category.id);
      }
    }

    const { root } = modal({
      title: heading,
      onClose: () => finish(null),
      body: [
        newCategoryRow,
        el('div.k-divider'),
        listEl,
      ],
      foot: [button('Cancel', { variant: 'ghost', onClick: () => finish(null) })],
    });

    function finish(categoryId) {
      ctx.closeModal(root);
      resolve(categoryId ?? null);
    }

    renderAddRow();
    renderCategories();
    ctx.openModal(root);
  });
}

/**
 * Shown when the video cannot get a workspace — currently only when a Free-plan
 * quota is in the way.
 */
export function blockedDialog(ctx, { title, message }) {
  const { root } = modal({
    title,
    onClose: () => ctx.closeModal(root),
    body: [el('p.k-note', { text: message }), emptyState('Premium removes every limit.')],
    foot: [button('OK', { variant: 'primary', onClick: () => ctx.closeModal(root) })],
  });
  ctx.openModal(root);
}
