// PRAC-21 오솔길 진도: 단원 이정표·발자국 자리·이어 풀 곳 계산
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTrail, footPose, footprintSpots, trailPoint, trailText } from '../lib/practice/trail.ts';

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
  // 그림은 발가락이 위(-y)인 왼발 → 접선 각도 + 90도 돌리면 발가락이 가는 쪽(+x), 오른발만 좌우 뒤집기
  assert.deepEqual(footPose({ angle: 0, left: true }), { rotate: 90, mirror: false });
  assert.deepEqual(footPose({ angle: 10, left: false }), { rotate: 100, mirror: true });
  const spots = footprintSpots(Array(8).fill(1));
  spots.forEach((s, i) => {
    const t = (i + 0.5) / 8, a = trailPoint(t - 0.001), b = trailPoint(t + 0.001);
    const tangent = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
    assert.ok(Math.abs(s.angle - tangent) < 0.5, `${i}: 회전각 ${s.angle} vs 접선 ${tangent}`);
    assert.ok(Math.abs(s.angle) < 90, '앞이 오른쪽(가는 쪽)');
    // 위(0,-1)를 rotate만큼 돌린 방향 = 접선 방향
    const rr = (footPose(s).rotate * Math.PI) / 180;
    assert.ok(Math.abs(Math.atan2(-Math.cos(rr), Math.sin(rr)) * 180 / Math.PI - tangent) < 0.5);
    assert.equal(s.left, i % 2 === 0);
    const c = trailPoint(t), r = (c.angle * Math.PI) / 180;
    // 가는 쪽 기준 왼쪽 = 법선(sin, -cos) 방향(SVG y 아래)
    const side = (s.x - c.x) * Math.sin(r) - (s.y - c.y) * Math.cos(r);
    assert.ok(i % 2 === 0 ? side > 0 : side < 0, `${i}: 왼발은 왼쪽`);
  });
});

// PRAC-28 「읽기 자료부터 열려야 하는데 퀴즈1부터 열리는거같은데」 — 시작 안 한 단원은 이론 쪽부터
import { bankResumeTarget } from '../lib/practice/trail.ts';

const items = [{ id: 'a1', unit: 'A' }, { id: 'a2', unit: 'A' }, { id: 'b1', unit: 'B' }, { id: 'b2', unit: 'B' }];
const theory = [{ n: 1, unit: 'A' }, { n: 2, unit: 'B' }];
const set = (...xs) => (x) => xs.includes(x);

test('이어 풀기: 처음 여는 과목은 1단원 이론 쪽', () => {
  assert.deepEqual(bankResumeTarget(items, theory, set(), set()), { kind: 'theory', n: 1 });
});
test('이어 풀기: 이론을 읽었으면 그 단원 첫 문제', () => {
  assert.deepEqual(bankResumeTarget(items, theory, set(), set(1)), { kind: 'problem', id: 'a1' });
});
test('이어 풀기: 앞 단원을 다 풀고 다음 단원은 안 읽었으면 다음 단원 이론 쪽', () => {
  assert.deepEqual(bankResumeTarget(items, theory, set('a1', 'a2'), set(1)), { kind: 'theory', n: 2 });
});
test('이어 풀기: 단원을 이미 시작했으면(다른 기기에서 읽었어도) 다음 안 푼 문제', () => {
  assert.deepEqual(bankResumeTarget(items, theory, set('a1', 'a2', 'b1'), set()), { kind: 'problem', id: 'b2' });
});
test('이어 풀기: 마지막으로 연 안 푼 문제가 우선, 이론 쪽 없는 단원은 문제로', () => {
  assert.deepEqual(bankResumeTarget(items, theory, set('a1'), set(1), 'a2'), { kind: 'problem', id: 'a2' });
  assert.deepEqual(bankResumeTarget(items, [], set(), set()), { kind: 'problem', id: 'a1' });
  assert.equal(bankResumeTarget([], theory, set(), set()), null);
});
test('오솔길 띠: 시작 안 한 단원의 이정표·「지금 여기」는 이론 쪽', () => {
  const intro = (n) => ({ href: `/t/${n}`, title: `이론 ${n}` });
  const d = buildTrail([{ ...u('A', [1, 1]), intro: intro(1) }, { ...u('B', [0, 0]), intro: intro(2) }]);
  assert.equal(d.units[0].href, '/x/A0'); // 다 푼 단원은 그대로
  assert.equal(d.units[1].href, '/t/2');
  assert.equal(d.next.href, '/t/2');
  const e = buildTrail([{ ...u('A', [1, 0]), intro: intro(1) }]);
  assert.equal(e.next.href, '/x/A1'); // 시작한 단원은 다음 문제
});
