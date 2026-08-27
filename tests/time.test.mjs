import test from 'node:test';
import assert from 'node:assert/strict';

import {
  formatTime, formatExact, formatCoarse, parseTime,
  smartTimeToSeconds, secondsToUnits, unitsForDuration, clampToVideo, roundTo,
} from '../src/core/time.js';

test('formatTime shows hours only when needed', () => {
  assert.equal(formatCoarse(0), '0:00');
  assert.equal(formatCoarse(59), '0:59');
  assert.equal(formatCoarse(60), '1:00');
  assert.equal(formatCoarse(3599), '59:59');
  assert.equal(formatCoarse(3600), '1:00:00');
  assert.equal(formatCoarse(7 * 3600 + 31 * 60 + 21), '7:31:21');
});

test('formatExact keeps two decimals, as bookmarks and search results need', () => {
  // 01:42:18.37 from the specification.
  assert.equal(formatExact(1 * 3600 + 42 * 60 + 18.37), '1:42:18.37');
  assert.equal(formatExact(3 * 3600 + 42 * 60 + 1.25), '3:42:01.25');
  assert.equal(formatExact(0), '0:00.00');
});

test('formatTime rounds up across a boundary rather than dropping the fraction', () => {
  assert.equal(formatCoarse(59.6), '1:00');
  assert.equal(formatExact(59.999), '1:00.00');
});

test('formatTime renders days when the video is long enough', () => {
  assert.equal(formatCoarse(25 * 3600), '1:01:00:00');
});

test('formatTime survives nonsense', () => {
  assert.equal(formatTime(NaN), '--:--');
  assert.equal(formatTime(Infinity), '--:--');
});

test('parseTime reads 1 to 4 colon-separated groups', () => {
  assert.equal(parseTime('90'), 90);
  assert.equal(parseTime('1:30'), 90);
  assert.equal(parseTime('1:00:00'), 3600);
  assert.equal(parseTime('1:01:00:00'), 25 * 3600);
  assert.equal(parseTime('3:42:01.25'), 3 * 3600 + 42 * 60 + 1.25);
  assert.equal(parseTime('nope'), null);
  assert.equal(parseTime(''), null);
  assert.equal(parseTime('1:2:3:4:5'), null);
});

test('unitsForDuration follows the four duration bands', () => {
  assert.deepEqual(unitsForDuration(30), ['s']);
  assert.deepEqual(unitsForDuration(59.9), ['s']);
  assert.deepEqual(unitsForDuration(60), ['m', 's']);
  assert.deepEqual(unitsForDuration(3599), ['m', 's']);
  assert.deepEqual(unitsForDuration(3600), ['h', 'm', 's']);
  assert.deepEqual(unitsForDuration(10 * 3600), ['h', 'm', 's']);
  assert.deepEqual(unitsForDuration(24 * 3600), ['d', 'h', 'm', 's']);
});

test('smart time input accepts values outside their normal range', () => {
  // The specification's example: 3h 123m 68.3s is 5h 4m 8.3s.
  const total = smartTimeToSeconds({ h: '3', m: '123', s: '68.3' });
  assert.equal(total, 5 * 3600 + 4 * 60 + 8.3);
  assert.deepEqual(secondsToUnits(total), { d: 0, h: 5, m: 4, s: 8.3 });
});

test('smart time input treats 100 minutes as 1h 40m', () => {
  assert.equal(smartTimeToSeconds({ m: '100' }), 6000);
  assert.deepEqual(secondsToUnits(6000), { d: 0, h: 1, m: 40, s: 0 });
});

test('smart time input ignores blanks but rejects garbage', () => {
  assert.equal(smartTimeToSeconds({ h: '', m: '5', s: '' }), 300);
  assert.equal(smartTimeToSeconds({}), null);
  assert.equal(smartTimeToSeconds({ m: '  ' }), null);
  assert.equal(smartTimeToSeconds({ m: 'abc' }), null);
  assert.equal(smartTimeToSeconds({ m: '-4' }), null);
});

test('clampToVideo never leaves the video', () => {
  assert.equal(clampToVideo(-10, 100), 0);
  assert.equal(clampToVideo(150, 100), 100);
  assert.equal(clampToVideo(42.375, 100), 42.38);
});

test('roundTo keeps two decimals without float drift', () => {
  assert.equal(roundTo(12345.678), 12345.68);
  assert.equal(roundTo(0.005), 0.01);
});
