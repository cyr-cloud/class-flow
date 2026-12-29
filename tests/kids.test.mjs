import test from 'node:test';
import assert from 'node:assert/strict';
import { CATS } from '../lib/space/cats.ts';
import { GOLMOK, GOLMOK_SHOPS } from '../lib/space/golmok.ts';
import { KIDS, KID_NEAR, kidCell, nearKid } from '../lib/space/kids.ts';

test('가게마다 꼬마가 한 명씩 있다(가게의 퀴즈 표시를 꼬마에게만 두므로)', () => assert.deepEqual(KIDS.map((k) => k.id).sort(), Object.keys(GOLMOK_SHOPS).sort()));
test('꼬마는 자기 가게 문 옆, 막히지 않은 곳에 선다', () => {
  for (const k of KIDS) { const s = GOLMOK_SHOPS[k.id]; assert.ok(GOLMOK.walkable(k) && !GOLMOK.solidAt(k, 30), k.name); const patio = ['cafe', 'book', 'food'].includes(k.id); assert.ok(Math.hypot(k.x - s.x, k.y - s.y) < (patio ? 330 : 150), k.name); if (patio) assert.ok(k.y > 1125, `${k.name}가 테이블에 가려진다`); }
});
test('꼬마는 고양이가 다니는 길에서 떨어져 있다', () => {
  const far = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t); };
  for (const k of KIDS) for (const c of CATS) c.path.forEach((a, i) => assert.ok(far(k, a, c.path[(i + 1) % c.path.length]) > 85, `${k.name} · ${c.name}`));
});
test('꼬마는 대부분 가만히 서 있다가 가끔 웃고, 다가가면 웃으며 맞는다', () => {
  for (const k of KIDS) {
    const cells = Array.from({ length: 120 }, (_, i) => kidCell(k, i * 100, false));
    assert.deepEqual([...new Set(cells)].sort(), [0, 1, 2, 3]); assert.ok(cells.filter((c) => c === 0).length > 90);
    for (let t = 0; t < 12000; t += 100) assert.ok([1, 3].includes(kidCell(k, t, true)));
    assert.equal(nearKid({ x: k.x + 10, y: k.y + 40 })?.id, k.id); assert.equal(nearKid({ x: k.x, y: k.y + KID_NEAR + 1 }), null);
  }
});
