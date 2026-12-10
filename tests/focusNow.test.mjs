import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clock, focusLeft, parseFocusNow } from '../lib/space/focusNow.ts';

const T = 1_800_000_000_000;
test('GAME-155: only a running focus from the village or the training room is read', () => {
  const f = { since: T, minutes: 25, from: 'village' };
  assert.deepEqual(parseFocusNow(JSON.stringify(f), T + 60_000), f);
  assert.equal(parseFocusNow(JSON.stringify(f), T + 25 * 60_000), null, '끝난 집중');
  assert.equal(parseFocusNow(JSON.stringify({ ...f, minutes: 30 }), T), null);
  assert.equal(parseFocusNow(JSON.stringify({ ...f, from: 'shop' }), T), null);
  assert.equal(parseFocusNow('not json', T), null);
  assert.equal(parseFocusNow(null, T), null);
  assert.equal(parseFocusNow(JSON.stringify({ ...f, since: T + 10 * 60_000 }), T), null, '앞날 시각');
});
test('GAME-155: remaining time and its label', () => {
  const f = { since: T, minutes: 50, from: 'train' };
  assert.equal(focusLeft(f, T + 10 * 60_000), 40 * 60_000);
  assert.equal(focusLeft(f, T + 60 * 60_000), 0);
  assert.equal(clock(40 * 60_000), '40:00');
  assert.equal(clock(65_400), '1:06');
  assert.equal(clock(0), '0:00');
});
