import {test} from 'node:test';
import assert from 'node:assert/strict';
import {daytime, pickDaytime} from '../lib/space/daytime.ts';

const kst = (h, m = 0) => new Date(Date.UTC(2026, 11, 2, h - 9, m)); // 한국 시각 h시

test('the village follows Korean time in four steps', () => {
  assert.equal(daytime(kst(5, 59)), 'night');
  assert.equal(daytime(kst(6)), 'morning');
  assert.equal(daytime(kst(9, 59)), 'morning');
  assert.equal(daytime(kst(10)), 'day');
  assert.equal(daytime(kst(16, 59)), 'day');
  assert.equal(daytime(kst(17)), 'evening');
  assert.equal(daytime(kst(20)), 'night');
  assert.equal(daytime(kst(0)), 'night');
});

test('a time can be picked from the address for checking, anything else is ignored', () => {
  assert.equal(pickDaytime('?time=night', kst(12)), 'night');
  assert.equal(pickDaytime('?time=midnight', kst(12)), 'day');
  assert.equal(pickDaytime('', kst(18)), 'evening');
});
