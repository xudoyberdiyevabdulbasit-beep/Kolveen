import test from 'node:test';
import assert from 'node:assert/strict';

import { normalise, findMatches, searchTranscript, highlightSegments, MODE } from '../src/core/search.js';

const cues = [
  { start: 10.5, end: 13.0, text: 'I love pointers.' },
  { start: 42.25, end: 45.0, text: 'A Pointer is just an address.' },
  { start: 90.0, end: 93.5, text: 'Programming in C++ (the hard way).' },
  { start: 120.0, end: 124.0, text: 'No match in this line at all.' },
];

const chapters = [
  { index: 1, title: 'Intro', start: 0, end: 60 },
  { index: 2, title: 'Pointers', start: 60, end: 200 },
];

test('normalise strips case, spaces and punctuation and maps back to the original', () => {
  const { text, map } = normalise('I love (pointers).');
  assert.equal(text, 'ilovepointers');
  // 'p' is at normalised index 5; in the original it sits after "I love (".
  assert.equal('I love (pointers).'[map[5]], 'p');
});

test('normal search ignores case', () => {
  assert.equal(findMatches('A Pointer is here', 'pointer', MODE.normal).length, 1);
});

test('normal search matches partial words', () => {
  const ranges = findMatches('I love pointers.', 'point', MODE.normal);
  assert.deepEqual(ranges, [[7, 12]]);
  assert.equal('I love pointers.'.slice(7, 12), 'point');
});

test('normal search ignores punctuation, spaces and parentheses', () => {
  assert.equal(findMatches('Programming in C++ (the hard way).', 'thehard', MODE.normal).length, 1);
  assert.equal(findMatches('for-loop', 'for loop', MODE.normal).length, 1);
  assert.equal(findMatches('Hello, world', 'helloworld', MODE.normal).length, 1);
});

test('perfect search is case sensitive', () => {
  assert.equal(findMatches('A Pointer is here', 'pointer', MODE.perfect).length, 0);
  assert.equal(findMatches('A Pointer is here', 'Pointer', MODE.perfect).length, 1);
});

test('perfect search does not match partial words', () => {
  // The specification's example: searching "p" must not find "pointer".
  assert.equal(findMatches('I love pointers.', 'p', MODE.perfect).length, 0);
  assert.equal(findMatches('I love pointers.', 'pointer', MODE.perfect).length, 0);
  assert.equal(findMatches('I love pointers.', 'pointers', MODE.perfect).length, 1);
});

test('perfect search treats punctuation as a boundary, not as part of the word', () => {
  assert.equal(findMatches('I love pointers.', 'love', MODE.perfect).length, 1);
  assert.equal(findMatches('(pointers)', 'pointers', MODE.perfect).length, 1);
});

test('perfect search requires exact spacing', () => {
  assert.equal(findMatches('for loop', 'for  loop', MODE.perfect).length, 0);
  assert.equal(findMatches('for loop', 'for loop', MODE.perfect).length, 1);
});

test('search results are numbered chronologically from 1', () => {
  const { results, total } = searchTranscript(cues, 'point', { chapters });
  assert.equal(total, 2);
  assert.deepEqual(results.map((r) => r.number), [1, 2]);
  assert.deepEqual(results.map((r) => r.start), [10.5, 42.25]);
});

test('search results carry the chapter containing them', () => {
  const { results } = searchTranscript(cues, 'point', { chapters });
  assert.equal(results[0].chapter.title, 'Intro');
  assert.equal(results[1].chapter.title, 'Intro');
  const later = searchTranscript(cues, 'match', { chapters });
  assert.equal(later.results[0].chapter.title, 'Pointers');
});

test('a video without chapters yields no chapter information', () => {
  const { results } = searchTranscript(cues, 'point', { chapters: [] });
  assert.equal(results[0].chapter, null);
});

test('perfect search narrows the same query', () => {
  const normal = searchTranscript(cues, 'pointer', { mode: MODE.normal });
  const perfect = searchTranscript(cues, 'pointer', { mode: MODE.perfect });
  assert.equal(normal.total, 2);          // "pointers." and "Pointer"
  assert.equal(perfect.total, 0);         // neither is exactly "pointer"
});

test('an empty query returns nothing rather than everything', () => {
  assert.equal(searchTranscript(cues, '').total, 0);
  assert.equal(searchTranscript(cues, '   ').total, 0);
});

test('limit caps materialised results but total stays honest', () => {
  const many = Array.from({ length: 50 }, (_, i) => ({ start: i, end: i + 1, text: 'pointer' }));
  const { results, total, truncated } = searchTranscript(many, 'pointer', { limit: 10 });
  assert.equal(results.length, 10);
  assert.equal(total, 50);
  assert.equal(truncated, true);
});

test('highlightSegments splits a caption into plain and matched runs', () => {
  const segments = highlightSegments('I love pointers.', [[7, 12]]);
  assert.deepEqual(segments, [
    { text: 'I love ', match: false },
    { text: 'point', match: true },
    { text: 'ers.', match: false },
  ]);
});

test('highlightSegments handles a match at the very start and end', () => {
  assert.deepEqual(highlightSegments('abc', [[0, 3]]), [{ text: 'abc', match: true }]);
  assert.deepEqual(highlightSegments('abc', []), [{ text: 'abc', match: false }]);
});

test('overlapping matches are folded into one highlight', () => {
  const ranges = findMatches('aaaa', 'aa', MODE.normal);
  assert.deepEqual(ranges, [[0, 4]]);
});
