// PRAC-21 오솔길 진도: 단원 이정표·발자국 자리·이어 풀 곳 계산
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrail, FOOT, footprintSpots, trailPoint, trailText } from '../lib/practice/trail.ts';

const u = (name, dones) => ({ name, items: dones.map((d, i) => ({ id: `${name}${i}`, title: `${name}-${i}`, href: `/x/${name}${i}`, done: d })) });

test('푼 문제 수·단원별 진도·이어 풀 문제', () => {
  const d = buildTrail([u('A', [1, 1]), u('B', [1, 0, 0]), u('C', [1])]);
  assert.equal(d.total, 6);
  assert.equal(d.solved, 4);
  assert.deepEqual(d.units.map((x) => [x.solved, x.total]), [[2, 2], [1, 3], [1, 1]]);
  assert.equal(d.next.href, '/x/B1');
  assert.equal(d.units[0].href, '/x/A0'); // 다 푼 단원은 첫 문제로
  assert.equal(d.units[1].href, '/x/B1');
  assert.ok(Math.abs(d.units[1].from - 2 / 6) < 1e-9 && Math.abs(d.units[1].to - 5 / 6) < 1e-9);
});

test('발자국은 실제로 끝까지 푼 칸에만, 코드 단계는 길 칠하기에만', () => {
  const d = buildTrail([u('A', [1, 2 / 3, 0, 1])]);
  assert.equal(footprintSpots(d.slots).length, 2);
  assert.ok(Math.abs(d.fill - (1 + 2 / 3 + 1) / 4) < 1e-9);
  assert.equal(d.solved, 2);
});

test('0%·100%·빈 과목', () => {
  assert.equal(buildTrail([u('A', [0, 0])]).next.href, '/x/A0');
  const full = buildTrail([u('A', [1, 1])]);
  assert.equal(full.next, null);
  assert.equal(full.fill, 1);
  assert.equal(buildTrail([]).total, 0);
});

test('길 위 점은 그림 안에, 진도 문장은 문제 수로', () => {
  for (const t of [0, 0.25, 0.5, 1]) { const p = trailPoint(t); assert.ok(p.x > 0 && p.x < 1000 && p.y > 20 && p.y < 80); }
  const text = trailText('프롬프트 설계 기초', buildTrail([u('A', [1, 0]), u('B', [0])]));
  assert.match(text, /3문제 중 1문제/);
  assert.match(text, /A 1\/2/);
});

test('발자국은 가는 쪽(오른쪽 깃발)을 향하고 왼발·오른발이 번갈아 길 양쪽에', () => {
  // 모양: 앞(+x)에 발바닥·발가락, 뒤(-x)에 작은 뒤꿈치
  assert.ok(FOOT.heel.cx < FOOT.sole.cx && FOOT.toes.every((t) => t.cx > FOOT.sole.cx));
  assert.ok(FOOT.heel.rx < FOOT.sole.rx);
  const spots = footprintSpots(Array(8).fill(1));
  spots.forEach((s, i) => {
    const t = (i + 0.5) / 8, a = trailPoint(t - 0.001), b = trailPoint(t + 0.001);
    const tangent = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    assert.ok(Math.abs(s.angle - tangent) < 0.5, `${i}: 회전각 ${s.angle} vs 접선 ${tangent}`);
    assert.ok(Math.abs(s.angle) < 90, '앞이 오른쪽(가는 쪽)');
    assert.equal(s.left, i % 2 === 0);
    const c = trailPoint(t), r = (c.angle * Math.PI) / 180;
    // 가는 쪽 기준 왼쪽 = 법선(sin, -cos) 방향(SVG y 아래)
    const side = (s.x - c.x) * Math.sin(r) - (s.y - c.y) * Math.cos(r);
    assert.ok(i % 2 === 0 ? side > 0 : side < 0, `${i}: 왼발은 왼쪽`);
  });
});
