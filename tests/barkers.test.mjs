import test from 'node:test';
import assert from 'node:assert/strict';
import { approach, barkerAt, BARKERS, comeBack, CRY, LEASH, TOUT, TOUT_STOP } from '../lib/space/barkers.ts';
import { walkable } from '../lib/space/world.ts';

test('호객꾼은 걸을 수 있는 길로만 오가고 둘이 겹치지 않는다', () => {
  for (let s = 0; s < 64; s += 0.25) { const p = BARKERS.map((b) => barkerAt(b, s)); for (const q of p) { assert.ok(walkable(q), JSON.stringify(q)); assert.ok(q.row >= 0 && q.row < 4 && q.col >= 0 && q.col < 4); } assert.ok(Math.abs(p[0].x - p[1].x) > 400); }
});
test('다가와도 줄 길이만큼만 오고, 앞에서 멈추고, 제자리로 돌아간다', () => {
  const base = { x: 0, y: 0 }, off = { dx: 0, dy: 0 }, me = { x: 240, y: 0 }; for (let i = 0; i < 200; i++) approach(base, off, me, 16, () => true);
  assert.ok(Math.abs(240 - off.dx - TOUT_STOP) < 2 && off.dx <= LEASH); for (let i = 0; i < 200; i++) comeBack(off, 16); assert.deepEqual(off, { dx: 0, dy: 0 });
  assert.equal(approach(base, off, me, 16, () => false), false); assert.equal(off.dx, 0);
});
test('말에 가운뎃점을 쓰지 않고 때마다 세 가지씩 있다', () => { for (const l of [CRY, TOUT]) for (const m of ['apply', 'full', 'soon', 'open']) { assert.equal(l[m].length, 3); assert.doesNotMatch(l[m].join(), /·/); } });
