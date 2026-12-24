import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rankChanges} from '../lib/lecture/rankMotion.ts';

test('rank motion shows score gain and rank rise', () => {
  const prev = [{name: '가', rank: 1, score: 6}, {name: '나', rank: 2, score: 4}, {name: '다', rank: 3, score: 1}];
  const next = [{name: '나', rank: 1, score: 7}, {name: '가', rank: 2, score: 6}, {name: '다', rank: 3, score: 1}, {name: '라', rank: 4, score: 1}];
  const c = rankChanges(prev, next);
  assert.deepEqual(c.get('나'), {gain: 3, up: 1});
  assert.equal(c.has('가'), false);
  assert.equal(c.has('다'), false);
  assert.deepEqual(c.get('라'), {gain: 1, up: 0});
});

test('first ranking shows no motion', () => {
  assert.equal(rankChanges([], [{name: '가', rank: 1, score: 3}]).size, 0);
});
