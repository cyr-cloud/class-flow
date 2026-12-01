import {test} from 'node:test';
import assert from 'node:assert/strict';
import {STROLL, mayStroll, nextSpot} from '../lib/characters/stroll.ts';

test('always walks inside the lane and never takes a tiny step', () => {
  for (const width of [300, 343, 948]) {
    const max = width - STROLL.size;
    for (let x = 0; x <= max; x += 7) for (let r = 0; r < 1; r += 0.05) {
      const to = nextSpot(x, width, r);
      assert.ok(to >= 0 && to <= max, `${width} ${x} ${to}`);
      assert.ok(Math.abs(to - x) >= Math.min(80, max / 2) - 1, `${width} ${x} ${to}`);
    }
  }
});

test('a lane that just shrank brings the character back inside; a tiny lane does not break', () => {
  assert.ok(nextSpot(900, 343, 0.99) <= 343 - STROLL.size);
  assert.equal(nextSpot(0, 50, 0.5), 0);
});

test('steps aside for questions and before the lesson starts', () => {
  assert.equal(mayStroll({items: []}, true), true);
  assert.equal(mayStroll(null, true), true);
  assert.equal(mayStroll({items: [{}]}, true), false);
  assert.equal(mayStroll(null, false), false);
});
