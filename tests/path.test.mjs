import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findPath, clearLine} from '../lib/space/path.ts';
import {MEDIEVAL} from '../lib/space/medieval.ts';
import {FANTASY} from '../lib/space/fantasy.ts';
import {HOUSES} from '../lib/space/houses.ts';

// 2026-12-20 학생 요청 「클릭했을때 앞에 가로막는거 있으면 돌아가도록」 「돌아서라도 찍은 좌표에 가야」
const ok = (m) => (p) => m.walkable(p);
const walkAll = (m, from, pts) => {
  let at = from;
  for (const p of pts) { assert.ok(clearLine(at, p, ok(m)), `막힌 곳을 지나간다 ${JSON.stringify(at)} → ${JSON.stringify(p)}`); at = p; }
  return at;
};

test('집 뒤에서 집 앞을 누르면 집을 돌아서 누른 곳에 닿는다', () => {
  for (const h of HOUSES) {
    const m = h.zone === 'medieval' ? MEDIEVAL : FANTASY;
    const from = {x: h.x, y: h.y - 160}, to = {x: h.x, y: h.y + 60};
    if (!m.walkable(from) || !m.walkable(to)) continue;
    assert.ok(!clearLine(from, to, ok(m)), h.id); // 곧장은 못 간다
    const pts = findPath(from, to, ok(m), m.area);
    assert.ok(pts && pts.length >= 2, h.id);
    const end = walkAll(m, from, pts);
    assert.ok(Math.hypot(end.x - to.x, end.y - to.y) < 1, h.id);
  }
});

test('막힌 곳(집 그림)을 누르면 그 둘레 가장 가까운 빈자리로 간다', () => {
  const h = HOUSES.find((x) => x.id === 'm4');
  const to = {x: h.x, y: h.y - 40};
  assert.ok(!MEDIEVAL.walkable(to));
  const from = {x: h.x - 400, y: h.y + 200};
  const pts = findPath(from, to, ok(MEDIEVAL), MEDIEVAL.area);
  assert.ok(pts);
  const end = walkAll(MEDIEVAL, from, pts);
  assert.ok(MEDIEVAL.walkable(end));
  assert.ok(Math.hypot(end.x - to.x, end.y - to.y) < 120);
});

test('집 그림 안에 끼어 있으면 먼저 빠져나와서 간다', () => {
  const h = HOUSES.find((x) => x.id === 'm4');
  const from = {x: h.x, y: h.y - 30};
  assert.ok(!MEDIEVAL.walkable(from));
  const to = {x: h.x, y: h.y + 300};
  const pts = findPath(from, to, ok(MEDIEVAL), MEDIEVAL.area);
  assert.ok(pts && MEDIEVAL.walkable(pts[0]));
  const end = walkAll(MEDIEVAL, pts[0], pts.slice(1));
  assert.ok(Math.hypot(end.x - to.x, end.y - to.y) < 1);
});

test('곧게 갈 수 있으면 누른 곳 하나만', () => {
  const m = MEDIEVAL;
  let from, to;
  for (let x = m.area.left + 100; x < m.area.right && !from; x += 50) for (let y = m.area.top + 100; y < m.area.bottom; y += 50) {
    const a = {x, y}, b = {x: x + 120, y};
    if (m.walkable(a) && clearLine(a, b, ok(m))) { from = a; to = b; break; }
  }
  assert.deepEqual(findPath(from, to, ok(m), m.area), [to]);
});
