import test from 'node:test';
import assert from 'node:assert/strict';

import { __resetMemory } from '../src/core/storage.js';
import {
  createWorkspace, getWorkspace, updateWorkspace, deleteWorkspace, listWorkspaces,
  recordPosition, addCategory, listCategories, deleteCategory, categoryName,
  progressOf, chapterProgressOf, UNSPECIFIED,
} from '../src/core/workspaces.js';
import {
  addBookmark, listBookmarks, countBookmarks, deleteBookmark, updateBookmark,
  addBookmarkCategory, listBookmarkCategories, deleteBookmarkCategory, describeMoment,
} from '../src/core/bookmarks.js';
import { normaliseChapters } from '../src/core/chapters.js';
import { loadTranscript, saveTranscript } from '../src/core/transcript.js';

const VIDEO = 'abc123XYZ_';

const chapters = normaliseChapters(
  [{ title: 'Intro', start: 0 }, { title: 'Pointers', start: 600 }, { title: 'Wrap up', start: 1200 }],
  1800,
);

test.beforeEach(() => __resetMemory());

/* ── Workspaces ─────────────────────────────────────────────────────────── */

test('a new workspace defaults to Unspecified and a pending transcript', async () => {
  const workspace = await createWorkspace({ videoId: VIDEO, video: { title: 'C++', duration: 1800, chapters } });
  assert.equal(workspace.categoryId, null);
  assert.equal(workspace.purpose, '');
  assert.equal(workspace.transcript.status, 'pending');
  assert.equal(workspace.bookmarkCount, 0);
  assert.equal(workspace.lastWatched, 0);
});

test('the purpose is optional and trimmed', async () => {
  const workspace = await createWorkspace({ videoId: VIDEO, purpose: '  Learning C++  ' });
  assert.equal(workspace.purpose, 'Learning C++');
});

test('updateWorkspace patches nested transcript state rather than replacing it', async () => {
  await createWorkspace({ videoId: VIDEO });
  const updated = await updateWorkspace(VIDEO, { transcript: { status: 'ready', cueCount: 42 } });
  assert.equal(updated.transcript.status, 'ready');
  assert.equal(updated.transcript.cueCount, 42);
  assert.equal('error' in updated.transcript, true, 'existing transcript fields survive');
});

test('lastWatched is a high-water mark that jumping backwards cannot lower', async () => {
  await createWorkspace({ videoId: VIDEO, video: { duration: 1800 } });
  await recordPosition(VIDEO, 900.5);
  let workspace = await getWorkspace(VIDEO);
  assert.equal(workspace.lastWatched, 900.5);

  await recordPosition(VIDEO, 120);
  workspace = await getWorkspace(VIDEO);
  assert.equal(workspace.lastWatched, 900.5, 'furthest point is unchanged');
  assert.equal(workspace.lastVisit.time, 120, 'but where they are now is updated');
});

test('deleting a workspace also removes its transcript and bookmarks', async () => {
  await createWorkspace({ videoId: VIDEO });
  await saveTranscript(VIDEO, { cues: [{ start: 0, end: 1, text: 'hi' }], lang: 'en' });
  await addBookmark(VIDEO, { moment: describeMoment({ time: 5, duration: 100 }) });

  await deleteWorkspace(VIDEO);
  assert.equal(await getWorkspace(VIDEO), null);
  assert.equal(await loadTranscript(VIDEO), null);
  assert.equal(await countBookmarks(VIDEO), 0);
});

test('workspaces are listed most-recently-visited first', async () => {
  await createWorkspace({ videoId: 'aaa' });
  await createWorkspace({ videoId: 'bbb' });
  await recordPosition('aaa', 10);
  const list = await listWorkspaces();
  assert.equal(list[0].videoId, 'aaa');
});

/* ── Workspace categories ───────────────────────────────────────────────── */

test('Unspecified is offered when browsing but never when assigning', async () => {
  await addCategory('University');
  const forAssigning = await listCategories();
  const forBrowsing = await listCategories({ includeUnspecified: true });
  assert.deepEqual(forAssigning.map((c) => c.name), ['University']);
  assert.deepEqual(forBrowsing.map((c) => c.name), ['Unspecified', 'University']);
});

test('adding a category twice is idempotent, case-insensitively', async () => {
  const first = await addCategory('Movies');
  const second = await addCategory('movies');
  assert.equal(first.id, second.id);
  assert.equal((await listCategories()).length, 1);
});

test('a blank category name is refused', async () => {
  assert.equal(await addCategory('   '), null);
  assert.equal((await listCategories()).length, 0);
});

test('deleting a category moves its workspaces to Unspecified rather than deleting them', async () => {
  const category = await addCategory('IOI prep');
  await createWorkspace({ videoId: VIDEO, categoryId: category.id });
  await deleteCategory(category.id);

  const workspace = await getWorkspace(VIDEO);
  assert.equal(workspace.categoryId, null, 'workspace survives, uncategorised');
  assert.equal((await listCategories()).length, 0);
});

test('Unspecified itself cannot be deleted', async () => {
  await addCategory('Keep me');
  await deleteCategory(UNSPECIFIED.id);
  assert.equal((await listCategories()).length, 1);
});

test('categoryName falls back to Unspecified for a missing or null id', async () => {
  const categories = await listCategories();
  assert.equal(categoryName(categories, null), 'Unspecified');
  assert.equal(categoryName(categories, 'gone'), 'Unspecified');
});

/* ── Derived workspace views ────────────────────────────────────────────── */

test('progressOf reports completed, remaining and percentage', () => {
  const progress = progressOf({ duration: 1000, lastWatched: 250 });
  assert.equal(progress.completed, 250);
  assert.equal(progress.remaining, 750);
  assert.equal(progress.percent, 25);
});

test('progressOf copes with a duration Kolveen never learned', () => {
  const progress = progressOf({ duration: 0, lastWatched: 100 });
  assert.equal(progress.percent, 0);
  assert.equal(progress.remaining, 0);
});

test('a chapter counts as complete only once it has been watched past its end', () => {
  const first = chapterProgressOf({ chapters, lastWatched: 300 });
  assert.equal(first.completed.length, 0, 'still inside chapter 1');

  const second = chapterProgressOf({ chapters, lastWatched: 650 });
  assert.deepEqual(second.completed.map((c) => c.title), ['Intro']);
  assert.deepEqual(second.remaining.map((c) => c.title), ['Pointers', 'Wrap up']);

  const done = chapterProgressOf({ chapters, lastWatched: 1800 });
  assert.equal(done.completed.length, 3);
  assert.equal(done.remaining.length, 0);
});

/* ── Bookmarks ──────────────────────────────────────────────────────────── */

test('describeMoment derives everything Kolveen can work out by itself', () => {
  const cues = [{ start: 700, end: 710, text: 'A pointer holds an address.' }];
  const moment = describeMoment({ time: 705.37, duration: 1800, chapters, cues });
  assert.equal(moment.time, 705.37);
  assert.equal(moment.chapterIndex, 2);
  assert.equal(moment.chapterName, 'Pointers');
  assert.equal(moment.remainingTime, 1094.63);
  assert.equal(moment.remainingChapters, 1);
  assert.equal(moment.subtitle, 'A pointer holds an address.');
});

test('describeMoment on a chapterless video reports null rather than a misleading zero', () => {
  const moment = describeMoment({ time: 10, duration: 100, chapters: [], cues: [] });
  assert.equal(moment.chapterIndex, null);
  assert.equal(moment.chapterName, null);
  assert.equal(moment.remainingChapters, null);
  assert.equal(moment.subtitle, '');
});

test('an empty bookmark name becomes Bookmark N', async () => {
  const moment = describeMoment({ time: 1, duration: 100 });
  const first = await addBookmark(VIDEO, { moment });
  const second = await addBookmark(VIDEO, { name: '   ', moment });
  assert.equal(first.name, 'Bookmark 1');
  assert.equal(second.name, 'Bookmark 2');
});

test('bookmark numbering never repeats after a deletion', async () => {
  const moment = describeMoment({ time: 1, duration: 100 });
  await addBookmark(VIDEO, { moment });
  const second = await addBookmark(VIDEO, { moment });
  await deleteBookmark(VIDEO, second.id);
  const third = await addBookmark(VIDEO, { moment });
  assert.equal(third.name, 'Bookmark 3', 'the sequence keeps counting');
});

test('a supplied name is kept as-is', async () => {
  const bookmark = await addBookmark(VIDEO, { name: 'The bit about pointers', moment: describeMoment({ time: 1 }) });
  assert.equal(bookmark.name, 'The bit about pointers');
});

test('bookmarks are listed in video order, not creation order', async () => {
  await addBookmark(VIDEO, { name: 'late', moment: describeMoment({ time: 900 }) });
  await addBookmark(VIDEO, { name: 'early', moment: describeMoment({ time: 30 }) });
  const items = await listBookmarks(VIDEO);
  assert.deepEqual(items.map((b) => b.name), ['early', 'late']);
});

test('bookmarks can be filtered by category, including Unspecified', async () => {
  const category = await addBookmarkCategory(VIDEO, 'Syntax');
  await addBookmark(VIDEO, { name: 'in category', categoryId: category.id, moment: describeMoment({ time: 10 }) });
  await addBookmark(VIDEO, { name: 'loose', moment: describeMoment({ time: 20 }) });

  assert.equal((await listBookmarks(VIDEO, { categoryId: 'all' })).length, 2);
  assert.deepEqual((await listBookmarks(VIDEO, { categoryId: category.id })).map((b) => b.name), ['in category']);
  assert.deepEqual((await listBookmarks(VIDEO, { categoryId: null })).map((b) => b.name), ['loose']);
});

test('bookmark categories are per video', async () => {
  await addBookmarkCategory('video-a', 'Syntax errors');
  assert.equal((await listBookmarkCategories('video-a')).length, 1);
  assert.equal((await listBookmarkCategories('video-b')).length, 0);
});

test('deleting a bookmark category returns its bookmarks to Unspecified', async () => {
  const category = await addBookmarkCategory(VIDEO, 'Temp');
  await addBookmark(VIDEO, { categoryId: category.id, moment: describeMoment({ time: 5 }) });
  await deleteBookmarkCategory(VIDEO, category.id);

  const items = await listBookmarks(VIDEO);
  assert.equal(items[0].categoryId, null);
  assert.equal((await listBookmarkCategories(VIDEO)).length, 0);
});

test('editing a bookmark changes the user fields and leaves the moment alone', async () => {
  const bookmark = await addBookmark(VIDEO, { moment: describeMoment({ time: 123.45, duration: 1800, chapters }) });
  const updated = await updateBookmark(VIDEO, bookmark.id, { name: 'Renamed', note: 'Revisit this' });
  assert.equal(updated.name, 'Renamed');
  assert.equal(updated.note, 'Revisit this');
  assert.equal(updated.time, 123.45);
  assert.equal(updated.chapterName, 'Intro');
});

test('editing a bookmark that does not exist is a no-op, not a crash', async () => {
  assert.equal(await updateBookmark(VIDEO, 'nope', { name: 'x' }), null);
});
