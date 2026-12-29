import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { CATS, EAT_MS, eatCell, FOLLOW_MS, followingCat, followLeft, moveCats, resetCats, startEat } from '../lib/space/cats.ts';

test('고양이마다 츄르 먹는 그림과 고맙다는 말, 비밀 이야기가 있다', () => {
  for (const c of CATS) { assert.ok(existsSync(`public/space/golmok/cats/${c.id}-churu.webp`), c.name); assert.ok(c.thanks && c.secret.length > 20, c.name); }
});
test('츄르를 먹고 나면 1분 동안 내가 간 길로 따라오고, 끝나면 제 길로 돌아간다', () => {
  resetCats();
  let t = 5_000_000; const c = CATS[0]; moveCats(t);
  const me = { x: c.x + 60, y: c.y + 40 }, at = { x: c.x, y: c.y }; startEat(c.id, t); const seen = new Set();
  for (; t < 5_000_000 + EAT_MS - 20; t += 16) { seen.add(eatCell(t)); moveCats(t, null, me); assert.equal(c.pose, 'eat'); assert.deepEqual({ x: c.x, y: c.y }, at); }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3]);
  assert.equal(followLeft(c.id, t), 0); moveCats(t += 40, null, me); assert.equal(followingCat(), c.id);
  assert.deepEqual([followLeft(c.id, t), followLeft(c.id, t + 30500), followLeft(CATS[1].id, t)], [60, 30, 0]);
  // ㄱ 자로 걷는다: 오른쪽으로 600, 아래로 500
  let was = { x: c.x, y: c.y }, far = 0;
  const go = (dx, dy, n) => { for (let i = 0; i < n; i++) { me.x += dx; me.y += dy; moveCats(t += 16, null, me); assert.ok(Math.hypot(c.x - was.x, c.y - was.y) < 30, '튐'); was = { x: c.x, y: c.y }; far = Math.max(far, Math.hypot(me.x - c.x, me.y - c.y)); } };
  go(5, 0, 120); const corner = { x: me.x, y: me.y }; go(0, 5, 100);
  assert.ok(far < 420, `너무 멀어짐 ${Math.round(far)}`);
  go(0, 0, 200); assert.equal(c.pose, 'sit'); assert.ok(Math.hypot(me.x - c.x, me.y - c.y) <= 150); assert.ok(Math.abs(c.x - corner.x) < 150);
  const other = CATS[1]; assert.notEqual(other.pose, 'eat');
  while (followingCat()) moveCats(t += 500, null, me);
  assert.ok(t - 5_000_000 >= FOLLOW_MS); assert.equal(c.fade, true);
  moveCats(t += 400, null, me); assert.equal(c.fade, false); const p = { x: c.x, y: c.y }; resetCats(); moveCats(t); assert.ok(Math.hypot(p.x - c.x, p.y - c.y) < 5);
});
test('골목을 나가면 따라다니기가 끝나고, 다른 고양이에게 주면 그 고양이가 따라온다', () => {
  resetCats(); let t = 9_000_000; const me = { x: 700, y: 1100 }; moveCats(t);
  startEat('hotteok', t); moveCats(t += EAT_MS, null, me); assert.equal(followingCat(), 'hotteok');
  startEat('bangul', t); assert.equal(followingCat(), null); moveCats(t += EAT_MS, null, me); assert.equal(followingCat(), 'bangul');
  moveCats(t += 16, null, null); assert.equal(followingCat(), null); resetCats();
});
test('화면이 1초 가까이 늦게 그려져도 고양이가 내 몸에 겹치지 않는다', () => {
  resetCats(); let t = 7_000_000; const c = CATS[0]; moveCats(t); const me = { x: c.x + 400, y: c.y + 60 };
  startEat(c.id, t); moveCats(t += EAT_MS, null, me);
  for (let i = 0; i < 8; i++) { moveCats(t += 900, null, me); assert.ok(Math.hypot(me.x - c.x, me.y - c.y) > 130); }
  assert.equal(c.pose, 'sit'); resetCats();
});
