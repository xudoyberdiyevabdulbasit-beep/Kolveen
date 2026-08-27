import test from 'node:test';
import assert from 'node:assert/strict';

import { resolveJump, nextDirection, DIRECTIONS, visibleUnits } from '../src/core/jump.js';
import { smartTimeToSeconds } from '../src/core/time.js';

const H = (h, m, s) => h * 3600 + m * 60 + s;
const ONE_HOUR = 3600;

test('the direction button cycles up, right, down, left', () => {
  assert.deepEqual(DIRECTIONS, ['absolute', 'forward', 'fromEnd', 'backward']);
  assert.equal(nextDirection('absolute'), 'forward');
  assert.equal(nextDirection('forward'), 'fromEnd');
  assert.equal(nextDirection('fromEnd'), 'backward');
  assert.equal(nextDirection('backward'), 'absolute');
});

test('up jumps to the exact timestamp, wherever the user is', () => {
  const from = (current) => resolveJump({ direction: 'absolute', amount: ONE_HOUR, current, duration: H(7, 0, 0) });
  assert.equal(from(0), ONE_HOUR);
  assert.equal(from(H(5, 21, 9)), ONE_HOUR);
});

test('right skips forward from the current position', () => {
  const target = resolveJump({
    direction: 'forward', amount: ONE_HOUR, current: H(5, 21, 9), duration: H(7, 0, 0),
  });
  assert.equal(target, H(6, 21, 9));
});

test('down measures back from the end of the video', () => {
  const target = resolveJump({
    direction: 'fromEnd', amount: ONE_HOUR, current: H(2, 0, 0), duration: H(7, 0, 0),
  });
  assert.equal(target, H(6, 0, 0));
});

test('down does not depend on where the user currently is', () => {
  const a = resolveJump({ direction: 'fromEnd', amount: ONE_HOUR, current: 0, duration: H(7, 0, 0) });
  const b = resolveJump({ direction: 'fromEnd', amount: ONE_HOUR, current: H(6, 59, 0), duration: H(7, 0, 0) });
  assert.equal(a, b);
});

test('left skips backward from the current position', () => {
  const target = resolveJump({
    direction: 'backward', amount: ONE_HOUR, current: H(5, 21, 9), duration: H(7, 0, 0),
  });
  assert.equal(target, H(4, 21, 9));
});

test('overshooting forward stops at the exact end of the video', () => {
  const duration = H(1, 0, 0);
  assert.equal(resolveJump({ direction: 'forward', amount: 99999, current: 100, duration }), duration);
  assert.equal(resolveJump({ direction: 'absolute', amount: 99999, current: 0, duration }), duration);
});

test('overshooting backward stops at 0:00', () => {
  assert.equal(resolveJump({ direction: 'backward', amount: 99999, current: 100, duration: 3600 }), 0);
  assert.equal(resolveJump({ direction: 'fromEnd', amount: 99999, current: 100, duration: 3600 }), 0);
});

test('decimal jump targets keep their precision', () => {
  const amount = smartTimeToSeconds({ h: '4', m: '12', s: '03.7' });
  assert.equal(resolveJump({ direction: 'absolute', amount, current: 0, duration: H(10, 0, 0) }), H(4, 12, 3.7));
});

test('an unparseable amount produces no jump at all', () => {
  assert.equal(resolveJump({ direction: 'absolute', amount: null, current: 0, duration: 100 }), null);
  assert.equal(resolveJump({ direction: 'absolute', amount: -5, current: 0, duration: 100 }), null);
});

test('visible Jump units default to the video duration', () => {
  assert.deepEqual(visibleUnits(45), ['s']);
  assert.deepEqual(visibleUnits(10 * 3600), ['h', 'm', 's']);
});

test('a user override pins a unit on or off regardless of duration', () => {
  // A 3-hour video normally shows h, m, s. Turning on `d` adds the day input.
  assert.deepEqual(visibleUnits(3 * 3600, { d: true }), ['d', 'h', 'm', 's']);
  // Turning off `h` removes it even though the duration implies it.
  assert.deepEqual(visibleUnits(3 * 3600, { h: false }), ['m', 's']);
  // `null` means keep following the duration.
  assert.deepEqual(visibleUnits(3 * 3600, { d: null, h: null }), ['h', 'm', 's']);
});
