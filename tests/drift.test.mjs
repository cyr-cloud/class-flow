import test from 'node:test';
import assert from 'node:assert/strict';
import { drift, toward, lean, bob, FEELS } from '../lib/space/drift.ts';

const DT = 1 / 60, open = () => true;
const run = (p, want, sec, feel = FEELS.mid, free = open, near) => { for (let t = 0; t < sec; t += DT) drift(p, typeof want === 'function' ? want(p) ?? { x: 0, y: 0 } : want, DT, feel, free, near); return p; };

test('최고 속도는 걷기와 같고, 손을 떼면 1초 안에 완전히 멈춘다', () => {
  const p = run({ x: 0, y: 0, vx: 0, vy: 0 }, { x: 300, y: 0 }, 2);
  assert.ok(p.vx > 297 && p.vx <= 300);
  const x = p.x; run(p, { x: 0, y: 0 }, 1);
  assert.equal(p.vx, 0); assert.ok(p.x - x > 20 && p.x - x < 60, `미끄러진 거리 ${p.x - x}`);
});
test('느낌 세 가지는 미끄러지는 거리가 차례로 길다. 시설 가까이에서는 짧다', () => {
  const slide = (f, near) => { const p = { x: 0, y: 0, vx: 300, vy: 0 }; run(p, { x: 0, y: 0 }, 3, f, open, near); return p.x; };
  assert.ok(slide(FEELS.soft) < slide(FEELS.mid) && slide(FEELS.mid) < slide(FEELS.far));
  assert.ok(slide(FEELS.mid, true) < slide(FEELS.mid) * 0.6);
});
test('벽은 넘지 못하고 살짝 되튄다. 느린 화면(장면이 띄엄띄엄)에서도 얇은 벽을 넘지 않는다', () => {
  const wall = (x) => x < 100 || x > 120, p = { x: 90, y: 0, vx: 510, vy: 0 };
  assert.equal(drift(p, { x: 510, y: 0 }, 0.05, FEELS.mid, wall).hit, true);
  assert.ok(p.x < 100); assert.ok(p.vx < 0);
});
test('누른 곳에 지나치지 않고 멈춘다', () => {
  for (const f of Object.values(FEELS)) {
    const p = { x: 0, y: 0, vx: 0, vy: 0 }; let far = 0;
    for (let t = 0; t < 6; t += DT) { drift(p, toward(p, { x: 600, y: 200 }, 300) ?? { x: 0, y: 0 }, DT, f, open); far = Math.max(far, p.x); }
    assert.ok(Math.hypot(p.x - 600, p.y - 200) < 12, `${p.x},${p.y}`); assert.ok(far < 640, `지나친 곳 ${far}`);
  }
});
test('기울기와 오르내림은 정한 만큼을 넘지 않는다', () => {
  assert.equal(lean(9999, 300), 11); assert.equal(lean(-9999, 300), -11);
  for (let i = 0; i < 100; i++) assert.ok(Math.abs(bob(i * 137, i)) <= 7);
});
