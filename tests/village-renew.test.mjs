import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync, readFileSync } from 'node:fs';
// 붉은 양 마을 개편(GAME-359). 그림 한 장이 빠지면 그 자리에 구멍이 난다
mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-05T12:00:00+09:00') });
const w = await import('../lib/space/world.ts');
test('1월 마을에서 쓰는 새 그림이 모두 있고 무겁지 않다', () => {
  const files = Object.values(w.VILLAGE_ART); assert.ok(files.length >= 29);
  let all = 0; for (const f of files) { assert.ok(existsSync(`public${f}`), f); all += statSync(`public${f}`).size; }
  assert.ok(all < 3_500_000, `${all}`);
});
test('마을에 놓인 것은 달 장식이나 새 그림 중 하나가 있다', () => {
  for (const k of new Set(w.VILLAGE.props.map((p) => p.kind))) assert.ok(w.VILLAGE_ART[k] || w.MONTH_FILES[k], k);
});
test('그림만 바뀌고 자리, 길, 앉는 곳은 그대로다', () => {
  const lib = w.VILLAGE.props.find((p) => p.kind === 'library'); assert.deepEqual([lib.x, lib.y], [1029, 643]);
  assert.ok(w.VILLAGE.props.some((p) => p.kind === 'blossom') && w.VILLAGE.props.some((p) => p.kind === 'tree'));
  for (const d of Object.values(w.DOORS)) assert.ok(w.walkable(d), JSON.stringify(d));
  assert.ok(w.VILLAGE.seats.length > 60);
});
test('오피스와 다른 존은 새 그림을 쓰지 않는다', () => {
  assert.match(readFileSync('components/space/SpaceRoom.tsx', 'utf8'), /where === "village" \? VILLAGE_ART : null/);
  for (const k of Object.keys(w.VILLAGE_ART)) assert.ok(!w.MONTH_FILES[k], k);
});
