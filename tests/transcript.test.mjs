import test from 'node:test';
import assert from 'node:assert/strict';

import { parseJson3, parseTimedTextXml, cueAt, subtitleAt, decodeEntities } from '../src/core/transcript.js';
import { normaliseChapters, chapterAt, remainingChaptersAfter, chapterLabel } from '../src/core/chapters.js';

test('parseJson3 turns millisecond events into timed cues', () => {
  const payload = {
    events: [
      { tStartMs: 10500, dDurationMs: 2500, segs: [{ utf8: 'I love ' }, { utf8: 'pointers.' }] },
      { tStartMs: 42250, dDurationMs: 2750, segs: [{ utf8: 'A Pointer' }] },
    ],
  };
  const cues = parseJson3(payload);
  assert.deepEqual(cues, [
    { start: 10.5, end: 13, text: 'I love pointers.' },
    { start: 42.25, end: 45, text: 'A Pointer' },
  ]);
});

test('parseJson3 accepts a JSON string as well as an object', () => {
  const cues = parseJson3(JSON.stringify({ events: [{ tStartMs: 0, dDurationMs: 1000, segs: [{ utf8: 'hi' }] }] }));
  assert.equal(cues.length, 1);
  assert.equal(cues[0].text, 'hi');
});

test('parseJson3 drops the blank spacer events YouTube emits', () => {
  const cues = parseJson3({
    events: [
      { tStartMs: 0, dDurationMs: 100 },                        // no segs at all
      { tStartMs: 100, dDurationMs: 100, segs: [{ utf8: '\n' }] }, // whitespace only
      { tStartMs: 200, dDurationMs: 100, segs: [{ utf8: 'real' }] },
    ],
  });
  assert.equal(cues.length, 1);
  assert.equal(cues[0].text, 'real');
});

test('overlapping auto-caption cues are clamped so each instant has one answer', () => {
  const cues = parseJson3({
    events: [
      { tStartMs: 0, dDurationMs: 5000, segs: [{ utf8: 'first' }] },
      { tStartMs: 2000, dDurationMs: 5000, segs: [{ utf8: 'second' }] },
    ],
  });
  assert.equal(cues[0].end, 2);
  assert.equal(cues[1].start, 2);
});

test('parseTimedTextXml reads the legacy captions format', () => {
  const xml = `<?xml version="1.0"?><transcript>
    <text start="1.5" dur="2">I love &amp;lt;pointers&amp;gt;</text>
    <text start="4.25" dur="1.75">A <b>Pointer</b></text>
  </transcript>`;
  const cues = parseTimedTextXml(xml);
  assert.equal(cues.length, 2);
  assert.equal(cues[0].start, 1.5);
  assert.equal(cues[0].end, 3.5);
  assert.equal(cues[1].text, 'A Pointer');
});

test('decodeEntities handles named and numeric references', () => {
  assert.equal(decodeEntities('a &amp; b &lt;c&gt; &#39;d&#39; &#x41;'), "a & b <c> 'd' A");
});

test('cueAt binary-searches to the caption on screen', () => {
  const cues = [
    { start: 0, end: 5, text: 'one' },
    { start: 5, end: 10, text: 'two' },
    { start: 10, end: 15, text: 'three' },
  ];
  assert.equal(cueAt(cues, 0).text, 'one');
  assert.equal(cueAt(cues, 4.99).text, 'one');
  assert.equal(cueAt(cues, 5).text, 'two');
  assert.equal(cueAt(cues, 14.9).text, 'three');
});

test('cueAt past the last caption returns the last thing that was said', () => {
  const cues = [{ start: 0, end: 5, text: 'only' }];
  assert.equal(cueAt(cues, 500).text, 'only');
});

test('cueAt before the first caption returns the first', () => {
  const cues = [{ start: 10, end: 15, text: 'later' }];
  assert.equal(cueAt(cues, 0).text, 'later');
});

test('subtitleAt is empty when there is no transcript', () => {
  assert.equal(subtitleAt([], 10), '');
  assert.equal(subtitleAt(null, 10), '');
});

/* ── Chapters ───────────────────────────────────────────────────────────── */

const raw = [
  { title: 'Intro', start: 0 },
  { title: 'Pointers', start: 600 },
  { title: 'References', start: 1200 },
];

test('normaliseChapters closes each range and numbers from 1', () => {
  const chapters = normaliseChapters(raw, 1800);
  assert.deepEqual(chapters.map((c) => [c.index, c.start, c.end]), [
    [1, 0, 600],
    [2, 600, 1200],
    [3, 1200, 1800],
  ]);
});

test('normaliseChapters sorts unordered input', () => {
  const chapters = normaliseChapters([raw[2], raw[0], raw[1]], 1800);
  assert.deepEqual(chapters.map((c) => c.title), ['Intro', 'Pointers', 'References']);
});

test('normaliseChapters on a video with no chapters gives an empty list', () => {
  assert.deepEqual(normaliseChapters([], 1800), []);
  assert.deepEqual(normaliseChapters(null, 1800), []);
});

test('chapterAt finds the chapter containing a moment', () => {
  const chapters = normaliseChapters(raw, 1800);
  assert.equal(chapterAt(chapters, 0).title, 'Intro');
  assert.equal(chapterAt(chapters, 599.9).title, 'Intro');
  assert.equal(chapterAt(chapters, 600).title, 'Pointers');
  assert.equal(chapterAt(chapters, 1799).title, 'References');
  assert.equal(chapterAt([], 100), null);
});

test('remainingChaptersAfter counts what comes next, and is null without chapters', () => {
  const chapters = normaliseChapters(raw, 1800);
  assert.equal(remainingChaptersAfter(chapters, 0), 2);
  assert.equal(remainingChaptersAfter(chapters, 700), 1);
  assert.equal(remainingChaptersAfter(chapters, 1500), 0);
  assert.equal(remainingChaptersAfter([], 100), null);
});

test('chapterLabel reads the way the specification asks', () => {
  assert.equal(chapterLabel({ index: 7, title: 'Pointers' }), 'Chapter 7 — Pointers');
  assert.equal(chapterLabel({ index: 7, title: '' }), 'Chapter 7');
  assert.equal(chapterLabel(null), null);
});
