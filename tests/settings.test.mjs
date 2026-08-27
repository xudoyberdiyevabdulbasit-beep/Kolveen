import test from 'node:test';
import assert from 'node:assert/strict';

import {
  mergeSettings, normaliseDisplacement, DEFAULT_SETTINGS, DEFAULT_MENU, DEFAULT_REMAINING, FUNCTIONS,
} from '../src/core/settings.js';
import { watchVideoId } from '../src/core/youtubeUrl.js';

test('defaults match the specification', () => {
  assert.equal(DEFAULT_SETTINGS.functionalities.perfectSearch, false);
  assert.equal(DEFAULT_SETTINGS.functionalities.instaBookmark, false);
  assert.equal(DEFAULT_SETTINGS.behaviour.pauseAfterBookmark, true);
  assert.equal(DEFAULT_SETTINGS.behaviour.pauseAfterSearch, false);
  assert.equal(DEFAULT_SETTINGS.behaviour.pauseAfterJump, true);
  assert.equal(DEFAULT_SETTINGS.appearance.theme, 'system');
  assert.equal(DEFAULT_SETTINGS.repeat.mode, 'infinite');
  assert.deepEqual(DEFAULT_MENU, ['nav', 'search', 'jump', 'bookmarks', 'addBookmark', 'settings']);
  assert.deepEqual(DEFAULT_REMAINING, ['lastWatched', 'perfectSearch', 'quickHistory', 'repeatVideo']);
});

test('mergeSettings keeps untouched branches intact', () => {
  const merged = mergeSettings(DEFAULT_SETTINGS, { appearance: { theme: 'dark' } });
  assert.equal(merged.appearance.theme, 'dark');
  assert.equal(merged.behaviour.pauseAfterBookmark, true);
  assert.equal(merged.functionalities.perfectSearch, false);
});

test('mergeSettings ignores keys that no longer exist', () => {
  const merged = mergeSettings(DEFAULT_SETTINGS, { legacyThing: true });
  assert.equal('legacyThing' in merged, false);
});

test('mergeSettings does not mutate the defaults', () => {
  mergeSettings(DEFAULT_SETTINGS, { appearance: { theme: 'dark' } });
  assert.equal(DEFAULT_SETTINGS.appearance.theme, 'system');
});

test('mergeSettings replaces arrays wholesale rather than merging them', () => {
  const merged = mergeSettings(DEFAULT_SETTINGS, { displacement: { menu: ['settings', 'search'] } });
  assert.deepEqual(merged.displacement.menu, ['settings', 'search']);
});

test('every known function appears exactly once after normalisation', () => {
  const { menu, remaining } = normaliseDisplacement({ menu: ['search'], remaining: [] });
  const all = [...menu, ...remaining];
  assert.equal(all.length, Object.keys(FUNCTIONS).length);
  assert.equal(new Set(all).size, all.length);
});

test('Settings can be reordered inside the menu', () => {
  const { menu } = normaliseDisplacement({ menu: ['settings', 'search', 'jump'], remaining: [] });
  assert.equal(menu[0], 'settings');
});

test('Settings can never be moved out of the menu', () => {
  const { menu, remaining } = normaliseDisplacement({
    menu: ['search'],
    remaining: ['settings', 'jump'],
  });
  assert.ok(menu.includes('settings'), 'Settings must stay in the menu');
  assert.ok(!remaining.includes('settings'));
  assert.ok(remaining.includes('jump'));
});

test('unknown function ids are dropped', () => {
  const { menu, remaining } = normaliseDisplacement({ menu: ['search', 'notAThing'], remaining: [] });
  assert.ok(!menu.includes('notAThing'));
  assert.ok(!remaining.includes('notAThing'));
});

test('a function listed in both zones is only kept once', () => {
  const { menu, remaining } = normaliseDisplacement({ menu: ['search'], remaining: ['search'] });
  assert.equal(menu.filter((id) => id === 'search').length, 1);
  assert.equal(remaining.filter((id) => id === 'search').length, 0);
});

test('a brand new function falls back to its shipped home', () => {
  // Simulate a user whose stored config predates `quickHistory`.
  const { menu, remaining } = normaliseDisplacement({
    menu: ['nav', 'search', 'settings'],
    remaining: ['lastWatched'],
  });
  assert.ok(remaining.includes('quickHistory'));
  assert.ok(menu.includes('jump'));
});

/* ── Where Kolveen appears ──────────────────────────────────────────────── */

test('Kolveen mounts on a watch page', () => {
  assert.equal(watchVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(watchVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s'), 'dQw4w9WgXcQ');
  assert.equal(watchVideoId('https://m.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
});

test('Kolveen stays away from Shorts', () => {
  assert.equal(watchVideoId('https://www.youtube.com/shorts/abc123def45'), null);
});

test('Kolveen stays away from every other YouTube page', () => {
  assert.equal(watchVideoId('https://www.youtube.com/'), null);
  assert.equal(watchVideoId('https://www.youtube.com/feed/subscriptions'), null);
  assert.equal(watchVideoId('https://www.youtube.com/@someone'), null);
  assert.equal(watchVideoId('https://www.youtube.com/playlist?list=PL123'), null);
  assert.equal(watchVideoId('https://www.youtube.com/watch'), null);
});

test('Kolveen is not fooled by a lookalike host', () => {
  assert.equal(watchVideoId('https://notyoutube.com/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(watchVideoId('https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ'), null);
  assert.equal(watchVideoId('not a url'), null);
});
