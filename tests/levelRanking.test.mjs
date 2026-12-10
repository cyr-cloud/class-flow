import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseRanking} from '../lib/ranking/model.ts';

test('레벨 랭킹: DB 결과를 레벨·얼굴 값으로 바꾸고 이상한 줄은 버린다', () => {
  const r = parseRanking({top: [
    {rank: 1, name: '김뚝딱', xp: 1089, me: false, char: 4, costume: 'xmas2026'},
    {rank: 1, name: '조고구마', xp: 1089, me: true, char: 7, costume: null},
    {rank: 3, name: '이름만', xp: 14, me: false, char: null},
    {rank: 'x', name: '이상한 줄', xp: 1},
  ], me: {rank: 1, xp: 1089, hidden: false}});
  assert.deepEqual(r.top.map((x) => [x.rank, x.name, x.level, x.look, x.me]), [
    [1, '김뚝딱', 30, '4x', false], [1, '조고구마', 30, '7', true], [3, '이름만', 1, null, false],
  ]);
  assert.deepEqual(r.me, {rank: 1, xp: 1089, level: 30, hidden: false});
});

test('레벨 랭킹: 경험치가 없거나 숨긴 사람·잘못된 값', () => {
  assert.equal(parseRanking(null), null);
  assert.deepEqual(parseRanking({top: [], me: {rank: null, xp: 0, hidden: true}}).me, {rank: null, xp: 0, level: 1, hidden: true});
  assert.deepEqual(parseRanking({}).top, []);
});
