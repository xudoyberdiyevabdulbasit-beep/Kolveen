import test from 'node:test';
import assert from 'node:assert/strict';

import { __resetMemory, local, KEYS } from '../src/core/storage.js';
import {
  LIMITS, checkQuota, getUsage, setPlan, getPlan, isPremium,
  recordBookmark, recordSearch, recordWorkspace,
} from '../src/core/entitlements.js';

test.beforeEach(() => __resetMemory());

test('the Free plan limits match the specification', () => {
  assert.equal(LIMITS.free.bookmarksPerDay, 10);
  assert.equal(LIMITS.free.searchesPerDay, 20);
  assert.equal(LIMITS.free.videosPerMonth, 4);
  assert.equal(LIMITS.free.maxVideoSeconds, 3 * 60 * 60);
});

test('Premium has no limits at all', () => {
  for (const value of Object.values(LIMITS.premium)) assert.equal(value, Infinity);
});

test('the plan can be switched and read back', async () => {
  await setPlan('free');
  assert.equal(await getPlan(), 'free');
  assert.equal(await isPremium(), false);
  await setPlan('premium');
  assert.equal(await isPremium(), true);
});

test('an unrecognised stored plan falls back rather than throwing', async () => {
  await local.set('kolveen:plan', 'enterprise');
  assert.ok(['free', 'premium'].includes(await getPlan()));
});

test('Free blocks the eleventh bookmark of the day', async () => {
  await setPlan('free');
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await checkQuota('bookmark')).allowed, true, `bookmark ${i + 1} should be allowed`);
    await recordBookmark();
  }
  const blocked = await checkQuota('bookmark');
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason, /10 bookmarks per day/);
});

test('Free blocks the twenty-first search of the day', async () => {
  await setPlan('free');
  for (let i = 0; i < 20; i += 1) await recordSearch();
  assert.equal((await checkQuota('search')).allowed, false);
});

test('Free blocks the fifth video of the month', async () => {
  await setPlan('free');
  for (let i = 0; i < 4; i += 1) await recordWorkspace();
  const blocked = await checkQuota('workspace', { duration: 600 });
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason, /4 videos per month/);
});

test('Free refuses videos of three hours or more', async () => {
  await setPlan('free');
  assert.equal((await checkQuota('workspace', { duration: 3 * 3600 - 1 })).allowed, true);
  const blocked = await checkQuota('workspace', { duration: 3 * 3600 });
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason, /shorter than 3 hours/);
});

test('Premium is never blocked', async () => {
  await setPlan('premium');
  for (let i = 0; i < 50; i += 1) { await recordBookmark(); await recordSearch(); await recordWorkspace(); }
  assert.equal((await checkQuota('bookmark')).allowed, true);
  assert.equal((await checkQuota('search')).allowed, true);
  assert.equal((await checkQuota('workspace', { duration: 10 * 3600 })).allowed, true);
  assert.equal((await checkQuota('premiumFeature')).allowed, true);
});

test('premium features are gated on the Free plan', async () => {
  await setPlan('free');
  const check = await checkQuota('premiumFeature');
  assert.equal(check.allowed, false);
  assert.match(check.reason, /Premium/);
});

test('daily counters roll over when the date changes', async () => {
  await setPlan('free');
  await local.set(KEYS.usage, { day: '2020-01-01', bookmarks: 10, searches: 20, month: '2020-01', videos: 4 });
  const usage = await getUsage();
  assert.equal(usage.bookmarks, 0);
  assert.equal(usage.searches, 0);
  assert.equal(usage.videos, 0);
  assert.equal((await checkQuota('bookmark')).allowed, true);
});

test('the monthly video counter rolls over independently of the daily ones', async () => {
  const today = new Date().toISOString().slice(0, 10);
  await local.set(KEYS.usage, { day: today, bookmarks: 3, searches: 1, month: '2020-01', videos: 4 });
  const usage = await getUsage();
  assert.equal(usage.bookmarks, 3, 'today\'s counters are kept');
  assert.equal(usage.videos, 0, 'last month\'s video count is reset');
});

test('an unknown action is allowed rather than silently blocking a feature', async () => {
  await setPlan('free');
  assert.equal((await checkQuota('somethingNew')).allowed, true);
});
