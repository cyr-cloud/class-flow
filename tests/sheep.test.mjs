import test, { mock } from 'node:test';
import assert from 'node:assert/strict';
// 새해 붉은 양(GAME-335). 지도는 1월 모양(트리가 없고 분수가 가운데)으로 불러온다
mock.timers.enable({ apis: ['Date'], now: Date.parse('2027-01-02T12:00:00+09:00') });
const { sheepAt, sheepOn, flee, SHEEP_COUNT, FLEE_SPEED, FLEE_MAX, CATCH_NEAR } = await import('../lib/space/sheep.ts');
const { VILLAGE, WORLD, SPEED, RUN, CHRISTMAS, APPLY_STAND } = await import('../lib/space/world.ts');

test('붉은 양은 2027년 1월(한국 시간)에만 있고, 그때는 눈과 트리가 없다', () => {
  assert.equal(CHRISTMAS, false);
  const kinds = new Set(VILLAGE.props.map((p) => p.kind)); assert.ok(kinds.has('janlamp') && kinds.has('janstatue') && !kinds.has('lamp') && !kinds.has('xmastree') && !kinds.has('snowman'));
  assert.deepEqual(APPLY_STAND, { x: 2100, y: 2330 });
  for (const [t, on] of [['2026-12-31T23:59:59', false], ['2027-01-01T00:00:00', true], ['2027-01-31T23:59:59', true], ['2027-02-01T00:00:00', false]]) assert.equal(sheepOn(Date.parse(`${t}+09:00`)), on, t);
});
test('양이 다니는 길: 마을 안에 있고 건물이나 분수에 거의 겹치지 않는다', () => {
  let bad = 0, all = 0; const where = new Map();
  for (let t = 0; t < 200_000; t += 1000) for (const s of sheepAt(Date.now() + t)) {
    all++; assert.ok(s.x > 60 && s.x < WORLD.width - 60 && s.y > 60 && s.y < WORLD.height - 20);
    if (!VILLAGE.walkable(s)) { bad++; const k = `${s.id} ${Math.round(s.x / 100) * 100},${Math.round(s.y / 100) * 100}`; where.set(k, (where.get(k) ?? 0) + 1); }
  }
  assert.equal(new Set(sheepAt(0).map((s) => s.id)).size, SHEEP_COUNT);
  assert.ok(bad / all < 0.03, `${(bad / all * 100).toFixed(1)}% ${[...where].sort((a, b) => b[1] - a[1]).slice(0, 14).join(' | ')}`);
});
test('걷는 사람보다 빠르지만 달리면 잡을 수 있고, 멀어지면 돌아온다', () => {
  assert.ok(FLEE_SPEED > SPEED && FLEE_SPEED < RUN);
  for (const from of [-300, 300]) {
    const at = { x: 1000, y: 1000 }, off = { dx: 0, dy: 0 }, me = { x: 1000 + from, y: 1000 }; let ms = 0;
    for (; ms < 8000; ms += 16) {
      flee(at, off, me, 16);
      const x = at.x + off.dx, d = Math.hypot(x - me.x, at.y + off.dy - me.y);
      if (d < CATCH_NEAR) break;
      const y = at.y + off.dy, far = Math.hypot(x - me.x, y - me.y); me.x += (x - me.x) / far * RUN * 0.016; me.y += (y - me.y) / far * RUN * 0.016;
    }
    assert.ok(ms < 5000, `${ms}ms`); assert.ok(Math.hypot(off.dx, off.dy) <= FLEE_MAX + 1e-6);
    for (let i = 0; i < 700; i++) flee(at, off, null, 16);
    assert.ok(Math.hypot(off.dx, off.dy) < 5);
  }
});
