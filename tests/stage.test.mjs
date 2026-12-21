// 크리에이터 스튜디오 무대(GAME-243): 계단으로 무대 바닥에 올라설 수 있고, 춤추는 사람 수만큼 조명이 켜진다
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as c from '../lib/space/creator.ts';

test('무대 바닥은 걸을 수 있고 가운데 계단으로 앞에서 올라온다', () => {
  const f = c.STAGE_FLOOR;
  for (let x = f.left + 20; x <= f.right - 20; x += 40) for (let y = f.top + 10; y <= f.bottom; y += 20) assert.ok(c.CREATOR.walkable({x, y}), `바닥 ${x},${y}`);
  for (let y = 3300; y >= f.top + 20; y -= 10) assert.ok(c.CREATOR.walkable({x: 4201, y}), `계단 ${y}`);
  assert.ok(!c.CREATOR.walkable({x: 3880, y: 3150}) && !c.CREATOR.walkable({x: 4520, y: 3150}), '양옆 무대 치마는 막힘');
  assert.ok(c.STAGE_DEPTH <= f.top, '바닥 위 사람이 무대 그림보다 앞에 그려진다');
});

test('춤추는 사람 수 → 조명', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map((n) => c.stageLights(n)), [
    {lit: 0, party: false}, {lit: 1, party: false}, {lit: 2, party: false}, {lit: 4, party: true}, {lit: 4, party: true}]);
  assert.ok(c.CREATOR_ZONES.find((z) => z.id === 'stage').open);
});

test('크리에이터 스튜디오는 왼쪽 아치로 들어오고 나간다(2026-12-22 「왼쪽에서 등장하게 해」)', async () => {
  const c = await import('../lib/space/creator.ts');
  assert.ok(c.CREATOR_START.x < 500 && c.CREATOR.walkable(c.CREATOR_START));
  assert.ok(!c.nearExit(c.CREATOR_START));
  for (let x = c.CREATOR_START.x; x >= 180; x -= 10) assert.ok(c.CREATOR.walkable({ x, y: 1650 }), `통로 ${x}`);
  assert.ok(c.nearExit({ x: 190, y: 1650 }));
});
