/**
 * The extension action popup.
 *
 * Deliberately thin: Kolveen's real interface lives on the YouTube player. This
 * popup exists to tell a first-time user where to look, to show their quota
 * usage, and — while there is no billing backend — to let them flip between the
 * Free and Premium code paths.
 */

import { getPlan, setPlan, getUsage, LIMITS } from '../core/entitlements.js';
import { listWorkspaces } from '../core/workspaces.js';

const planEl = document.querySelector('#plan');
const statsEl = document.querySelector('#stats');

function row(term, value) {
  const dt = document.createElement('dt');
  dt.textContent = term;
  const dd = document.createElement('dd');
  dd.textContent = value;
  statsEl.append(dt, dd);
}

function quota(used, limit) {
  return Number.isFinite(limit) ? `${used} / ${limit}` : `${used} / ∞`;
}

async function render() {
  const plan = await getPlan();
  const limits = LIMITS[plan];
  const usage = await getUsage();
  const workspaces = await listWorkspaces();

  planEl.textContent = plan === 'premium' ? 'Premium' : 'Free';
  statsEl.replaceChildren();
  row('Workspaces', String(workspaces.length));
  row('Bookmarks today', quota(usage.bookmarks, limits.bookmarksPerDay));
  row('Searches today', quota(usage.searches, limits.searchesPerDay));
  row('Videos this month', quota(usage.videos, limits.videosPerMonth));
  row('Max video length', Number.isFinite(limits.maxVideoSeconds) ? '3 hours' : 'No limit');
}

document.querySelector('#toggle-plan').addEventListener('click', async () => {
  const plan = await getPlan();
  await setPlan(plan === 'premium' ? 'free' : 'premium');
  render();
});

document.querySelector('#open-youtube').addEventListener('click', () => {
  chrome.tabs.create({ url: 'https://www.youtube.com/' });
});

render();
