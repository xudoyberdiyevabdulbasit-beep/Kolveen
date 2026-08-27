/**
 * Plan entitlements and the Free-plan quota counters.
 *
 * Free                          Premium ($4.99/mo)
 *   10 bookmarks / day            unlimited bookmarks
 *   20 searches / day             unlimited searches
 *   4 videos / month              unlimited videos
 *   videos under 3 hours          no length limit
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * NOTE ON THIS PRE-BACKEND BUILD
 *
 * Quotas can only be *authoritative* when a server says so; anything a content
 * script enforces is trivially bypassable. All of the machinery below is real
 * and wired up, but until the Kolveen account backend exists there is nobody to
 * sell a subscription to and nobody to verify one. So this build defaults to
 * `premium` and exposes a toggle in the extension action popup for exercising
 * the Free path. When the backend lands, `getPlan()` is the single function
 * that needs to start asking the server instead of local storage.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { KEYS, local } from './storage.js';

export const PLAN_KEY = 'kolveen:plan';

/** See the note above. Change to 'free' to make the shipped default restrictive. */
export const PRE_BACKEND_PLAN = 'premium';

export const LIMITS = {
  free: {
    bookmarksPerDay: 10,
    searchesPerDay: 20,
    videosPerMonth: 4,
    maxVideoSeconds: 3 * 60 * 60,
  },
  premium: {
    bookmarksPerDay: Infinity,
    searchesPerDay: Infinity,
    videosPerMonth: Infinity,
    maxVideoSeconds: Infinity,
  },
};

export async function getPlan() {
  const stored = await local.get(PLAN_KEY, null);
  return stored === 'free' || stored === 'premium' ? stored : PRE_BACKEND_PLAN;
}

export async function setPlan(plan) {
  await local.set(PLAN_KEY, plan === 'free' ? 'free' : 'premium');
}

export async function isPremium() {
  return (await getPlan()) === 'premium';
}

export async function getLimits() {
  return LIMITS[await getPlan()];
}

function dayKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function monthKey(now = new Date()) {
  return now.toISOString().slice(0, 7);
}

/**
 * Read the usage counters, rolling them over if the day or month has changed.
 * Rollover happens lazily on read, which avoids needing a scheduled alarm.
 */
export async function getUsage(now = new Date()) {
  const stored = (await local.get(KEYS.usage, null)) ?? {};
  const today = dayKey(now);
  const month = monthKey(now);
  const usage = {
    day: stored.day === today ? today : today,
    bookmarks: stored.day === today ? stored.bookmarks ?? 0 : 0,
    searches: stored.day === today ? stored.searches ?? 0 : 0,
    month: stored.month === month ? month : month,
    videos: stored.month === month ? stored.videos ?? 0 : 0,
  };
  return usage;
}

async function bump(field, now = new Date()) {
  const usage = await getUsage(now);
  usage[field] = (usage[field] ?? 0) + 1;
  await local.set(KEYS.usage, usage);
  return usage;
}

/**
 * Ask whether an action is allowed. Returns `{ allowed, reason }` so the caller
 * can show a specific, honest message rather than a generic "upgrade" wall.
 */
export async function checkQuota(action, context = {}) {
  const limits = await getLimits();
  const usage = await getUsage();

  switch (action) {
    case 'bookmark':
      if (usage.bookmarks >= limits.bookmarksPerDay) {
        return { allowed: false, reason: `Free plan allows ${limits.bookmarksPerDay} bookmarks per day. Resets tomorrow.` };
      }
      return { allowed: true };

    case 'search':
      if (usage.searches >= limits.searchesPerDay) {
        return { allowed: false, reason: `Free plan allows ${limits.searchesPerDay} searches per day. Resets tomorrow.` };
      }
      return { allowed: true };

    case 'workspace': {
      if (usage.videos >= limits.videosPerMonth) {
        return { allowed: false, reason: `Free plan allows ${limits.videosPerMonth} videos per month.` };
      }
      const duration = context.duration ?? 0;
      if (Number.isFinite(duration) && duration >= limits.maxVideoSeconds) {
        return { allowed: false, reason: 'Free plan only supports videos shorter than 3 hours.' };
      }
      return { allowed: true };
    }

    case 'premiumFeature': {
      const premium = await isPremium();
      return premium ? { allowed: true } : { allowed: false, reason: 'This is a Premium feature.' };
    }

    default:
      return { allowed: true };
  }
}

export const recordBookmark = () => bump('bookmarks');
/** Counted once per search *session*, not per keystroke — see searchPanel. */
export const recordSearch = () => bump('searches');
export const recordWorkspace = () => bump('videos');
