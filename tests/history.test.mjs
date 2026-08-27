import test from 'node:test';
import assert from 'node:assert/strict';

import { TimelineHistory } from '../src/core/history.js';

const H = (h, m, s) => h * 3600 + m * 60 + s;

test('a fresh history can go neither way', () => {
  const history = new TimelineHistory();
  assert.equal(history.canGoBack, false);
  assert.equal(history.canGoForward, false);
  assert.equal(history.goBack(100), null);
  assert.equal(history.goForward(100), null);
});

test('the specification\'s bookmark scenario', () => {
  // Watching at 3:21:01, the user clicks a bookmark at 2:21:08.
  const history = new TimelineHistory();
  history.recordDeparture(H(3, 21, 1));

  // The jump itself creates no entry; what got recorded is the departure.
  assert.equal(history.canGoBack, true);
  assert.equal(history.canGoForward, false);

  // They then watch ten seconds, to 2:21:18, and press ←.
  assert.equal(history.goBack(H(2, 21, 18)), H(3, 21, 1));

  // Pressing → returns to 2:21:18 — the position they were actually watching
  // from — and specifically NOT to the bookmark's 2:21:08.
  assert.equal(history.goForward(H(3, 21, 1)), H(2, 21, 18));
  assert.notEqual(history.goForward(H(3, 21, 1)), H(2, 21, 8));
});

test('decimal precision survives a round trip', () => {
  const history = new TimelineHistory();
  history.recordDeparture(H(3, 21, 1.3));
  assert.equal(history.goBack(H(2, 21, 18.77)), H(3, 21, 1.3));
  assert.equal(history.goForward(H(3, 21, 1.3)), H(2, 21, 18.77));
});

test('several departures stack up like browser history', () => {
  // Positions visited: 3:21:01 → 4:10:25 → currently 5:32:40.
  const history = new TimelineHistory();
  history.recordDeparture(H(3, 21, 1));
  history.recordDeparture(H(4, 10, 25));

  assert.equal(history.goBack(H(5, 32, 40)), H(4, 10, 25));
  assert.equal(history.goBack(H(4, 10, 25)), H(3, 21, 1));
  assert.equal(history.canGoBack, false);

  assert.equal(history.goForward(H(3, 21, 1)), H(4, 10, 25));
  assert.equal(history.goForward(H(4, 10, 25)), H(5, 32, 40));
  assert.equal(history.canGoForward, false);
});

test('a new departure clears the forward stack, as following a link does', () => {
  const history = new TimelineHistory();
  history.recordDeparture(1000);
  history.goBack(1200);
  assert.equal(history.canGoForward, true);

  history.recordDeparture(1000);
  assert.equal(history.canGoForward, false);
});

test('a repeated departure at the same instant is not recorded twice', () => {
  // Guards against a double-fired click needing two ← presses to undo.
  const history = new TimelineHistory();
  history.recordDeparture(500);
  history.recordDeparture(500.004);
  assert.equal(history.back.length, 1);
});

test('negative and non-numeric positions are clamped rather than stored', () => {
  const history = new TimelineHistory();
  history.recordDeparture(-50);
  assert.equal(history.goBack(10), 0);
  const other = new TimelineHistory();
  other.recordDeparture(undefined);
  assert.equal(other.goBack(10), 0);
});

test('the stacks are bounded', () => {
  const history = new TimelineHistory();
  for (let i = 0; i < 200; i += 1) history.recordDeparture(i);
  assert.ok(history.back.length <= 50);
  // The most recent departure is still the first one we return to.
  assert.equal(history.goBack(999), 199);
});

test('clear resets both directions', () => {
  const history = new TimelineHistory();
  history.recordDeparture(100);
  history.goBack(200);
  history.clear();
  assert.equal(history.canGoBack, false);
  assert.equal(history.canGoForward, false);
});
