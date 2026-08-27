/**
 * The Settings dropdown: five sections, each opening its own surface.
 *
 * The dropdown itself is a scrollable panel, so it can never grow past the
 * bottom of a small player or a short screen.
 */

import { panel, button, el, keyValue } from '../components.js';
import { formatCoarse } from '../../../core/time.js';
import { progressOf } from '../../../core/workspaces.js';
import { otherWorkspacesPanel } from './otherWorkspaces.js';
import { functionalitiesPanel } from './functionalities.js';
import { remainingFunctionsPanel } from './remainingFunctions.js';
import { displacementPanel } from './displacement.js';
import { appearancePanel } from './appearance.js';

export function settingsPanel(ctx) {
  const view = panel({
    title: 'Settings',
    onClose: () => ctx.closePanel(),
    flush: true,
  });

  const list = el('div.k-menu-list');
  const sections = [
    ['Other Workspaces', 'Open, edit and delete your other workspaces', () => ctx.openPanelNode(otherWorkspacesPanel(ctx))],
    ['Functionalities', 'Perfect Search, Jump units, Insta Bookmark', () => ctx.openPanelNode(functionalitiesPanel(ctx))],
    ['Remaining Functions', 'Last Watched, Repeat Video, Quick History', () => ctx.openPanelNode(remainingFunctionsPanel(ctx))],
    ['Displacement', 'Choose which functions appear in the menu, and in what order', () => ctx.openPanelNode(displacementPanel(ctx))],
    ['Appearance', 'Light, dark or system', () => ctx.openPanelNode(appearancePanel(ctx))],
  ];

  for (const [title, description, onClick] of sections) {
    const row = button('', { onClick });
    row.append(el('div', { style: { textAlign: 'left' } },
      el('strong', { text: title }),
      el('div.k-note', { text: description }),
    ));
    list.append(row);
  }

  view.body.append(list, el('div.k-divider'), currentWorkspaceCard(ctx));
  return { root: view.root };
}

/**
 * A summary of the workspace the user is currently in.
 *
 * "Other Workspaces" deliberately excludes the active one, so this card is
 * where the active workspace's transcript state and Redownload button live.
 */
function currentWorkspaceCard(ctx) {
  const workspace = ctx.workspace;
  if (!workspace) return el('div.k-empty', { text: 'No workspace for this video.' });

  const progress = progressOf(workspace);
  const status = ctx.transcript?.status ?? 'none';
  const statusText = {
    ready: `Ready — ${ctx.transcript?.cueCount ?? 0} captions${ctx.transcript?.lang ? ` (${ctx.transcript.lang})` : ''}`,
    pending: 'Downloading…',
    error: `Error — ${ctx.transcript?.error ?? 'unavailable'}`,
    none: 'Not on this device',
  }[status];

  const redownload = button('Redownload transcript', {
    variant: 'ghost',
    onClick: async () => {
      redownload.disabled = true;
      redownload.textContent = 'Downloading…';
      await ctx.redownloadTranscript();
      redownload.disabled = false;
      redownload.textContent = 'Redownload transcript';
      statusEl.textContent = ctx.transcript?.status === 'ready'
        ? `Ready — ${ctx.transcript.cueCount} captions`
        : `Error — ${ctx.transcript?.error ?? 'unavailable'}`;
    },
  });

  const statusEl = el('span', { text: statusText });

  return el('div.k-section', { style: { padding: '12px' } },
    el('h3', { text: 'This workspace' }),
    keyValue([
      ['Purpose', workspace.purpose || '—'],
      ['Category', ctx.workspaceCategoryName ?? 'Unspecified'],
      ['Bookmarks', String(workspace.bookmarkCount ?? 0)],
      ['Transcript', statusEl],
      ['Progress', `${formatCoarse(progress.completed)} of ${formatCoarse(progress.duration)} · ${progress.percent.toFixed(0)}%`],
    ]),
    el('div.k-row', {}, redownload),
  );
}
