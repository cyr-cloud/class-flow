import test from 'node:test';
import assert from 'node:assert/strict';
import { GOLMOK, GOLMOK_SHOPS } from '../lib/space/golmok.ts';
import { KIDS, KID_NEAR, kidAt, moveKids, nearKid } from '../lib/space/kids.ts';

test('가게마다 꼬마가 한 명씩 있다', () => assert.deepEqual(KIDS.map((k) => k.id).sort(), Object.keys(GOLMOK_SHOPS).sort()));
test('꼬마 길은 막힌 곳과 책상을 지나지 않는다', () => {
  for (const k of KIDS) for (let t = 0; t < 40000; t += 100) { const p = kidAt(k, t); assert.ok(GOLMOK.walkable(p) && !GOLMOK.solidAt(p, 30), `${k.name} ${Math.round(p.x)},${Math.round(p.y)}`); }
});
test('꼬마는 뛰기와 웃기를 모두 하고, 자리가 튀지 않는다', () => {
  for (const k of KIDS) {
    const seen = new Set(); let was = kidAt(k, 0);
    for (let t = 0; t < 60000; t += 50) { const p = kidAt(k, t); seen.add(p.pose); assert.ok(Math.hypot(p.x - was.x, p.y - was.y) < 12, `${k.name} 튐`); was = p; }
    assert.deepEqual([...seen].sort(), ['back', 'front', 'laugh', 'side']);
  }
});
test('다가가면 멈춰 웃고, 떠나면 제 시각을 따라잡는다', () => {
  let t = 1_000_000; moveKids(t);
  while (KIDS[0].pose === 'laugh') moveKids(t += 16);
  const x = KIDS[0].x, y = KIDS[0].y;
  for (let i = 0; i < 200; i++) moveKids(t += 16, null, 'bakery');
  assert.equal(KIDS[0].pose, 'laugh'); assert.ok(Math.hypot(KIDS[0].x - x, KIDS[0].y - y) < 5);
  assert.equal(nearKid({ x: KIDS[0].x + KID_NEAR - 10, y: KIDS[0].y })?.id, 'bakery');
  for (let i = 0; i < 800; i++) moveKids(t += 16);
  const p = kidAt(KIDS[0], t); assert.ok(Math.hypot(KIDS[0].x - p.x, KIDS[0].y - p.y) < 3);
});
test('꼬마가 쉬는 자리는 고양이가 쉬는 자리와 겹치지 않는다', async () => {
  const { CATS } = await import('../lib/space/cats.ts');
  for (const k of KIDS) for (const a of k.path.filter((s) => s.rest)) for (const c of CATS) for (const b of c.path.filter((s) => s.rest)) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > 90, `${k.name} · ${c.name}`);
});
