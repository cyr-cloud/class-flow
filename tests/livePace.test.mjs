import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDLE_WAIT, MAX_WAIT, MIN_WAIT, pollWait, ringWait} from '../lib/live/pace.ts';

test('without rings the screen keeps asking as before', () => {
  assert.equal(pollWait({ring: false, changed: true, last: 2000}), MIN_WAIT);
  assert.equal(pollWait({ring: false, changed: false, last: 700}), 1400);
  assert.equal(pollWait({ring: false, changed: false, last: 1400}), MAX_WAIT);
  assert.equal(pollWait({ring: false, changed: false, last: IDLE_WAIT}), MAX_WAIT);
  assert.equal(pollWait({ring: true, changed: true, last: 700}), IDLE_WAIT);
});

test('a slide change is fetched at once, other students answers wait a little', () => {
  for (const x of [0, 0.5, 1]) {
    assert.ok(ringWait('t', false, 5000, x) <= 250);
    assert.ok(ringWait('s', false, 0, x) >= 2200 && ringWait('s', false, 0, x) <= 3000);
    assert.ok(ringWait('s', true, 0, x) <= 1000);
    // 이모지 반응은 5초만 살아 있다
    assert.ok(ringWait('s', false, 0, x) + 300 + 600 < 5000);
  }
});
