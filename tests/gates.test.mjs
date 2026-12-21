// 존 경계선(2026-12-07 사용자 「존을 선 넘으면 입장가능하게」): 화면과 서버 값이 같고, 도착 자리가 다시 선 안이 아니다
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as world from '../lib/space/world.ts';
import * as o from '../lib/space/office.ts';
import * as m from '../lib/space/medieval.ts';
import * as f from '../lib/space/fantasy.ts';
import {GATE_BANDS} from '../chat-server/space.mjs';

test('화면과 서버의 경계선 값이 같다', () => {
  assert.deepEqual(GATE_BANDS.office.doorBand, world.VILLAGE_GATES.office);
  assert.deepEqual(GATE_BANDS.medieval.doorBand, world.VILLAGE_GATES.medieval);
  assert.deepEqual(GATE_BANDS.creator.doorBand, {...world.VILLAGE_GATES.creator}); // GAME-241 마을 오른쪽 끝 아치
  assert.deepEqual(GATE_BANDS.office.exitBand, o.OFFICE_EXIT_BAND);
  assert.deepEqual(GATE_BANDS.medieval.exitBand, m.MEDIEVAL_EXIT_BAND);
  // 판타지 모험대는 선이 아니라 양쪽 나무 아치 앞에서만 오간다(2026-12-13 3716626 「restrict fantasy arch transitions」)
  assert.equal(GATE_BANDS.fantasy, undefined);
});

test('도착 자리는 선 밖이라 바로 되돌아가지 않는다', () => {
  assert.equal(world.gateAt(o.OFFICE_OUTSIDE), null);
  assert.equal(world.gateAt(m.MEDIEVAL_OUTSIDE), null);
  assert.ok(!o.nearExit(o.OFFICE_START));
  assert.ok(!m.nearExit(m.MEDIEVAL_START));
  assert.ok(!f.nearExit(f.FANTASY_START));
  assert.ok(!f.nearFantasyDoor(f.FANTASY_OUTSIDE));
});

test('문 자리와 선 위아래·옆 어디서든 넘어간다', () => {
  assert.equal(world.gateAt(world.DOORS.office), 'office');
  assert.equal(world.gateAt({x: world.DOORS.office.x + 250, y: 640}), 'office');
  assert.equal(world.gateAt(world.DOORS.medieval), 'medieval');
  // 중세는 아치 문 폭만(2026-12-12 「문 너비로 좁혀」): 문 양옆 끝은 넘어가고, 맨 아래 줄 먼 곳은 아니다
  assert.equal(world.gateAt({x: 1900, y: 2730}), 'medieval');
  assert.equal(world.gateAt({x: 2260, y: 2730}), 'medieval');
  assert.equal(world.gateAt({x: 300, y: 2730}), null);
  assert.equal(world.gateAt({x: 3900, y: 2730}), null);
  assert.equal(world.gateAt(world.DOORS.library), null);
  // 중세에서 나갈 때도 성벽 문 폭만(2026-12-17 「문으로만 나가지는게 아니라 판정이 이상하네」)
  assert.ok(m.nearExit({x: 2540, y: 450}) && m.nearExit({x: 2860, y: 450}));
  assert.ok(!m.nearExit({x: 900, y: 450}) && !m.nearExit({x: 2300, y: 440}) && !m.nearExit({x: 3100, y: 440}));
  // 판타지는 아치 앞에서만: 문 자리는 넘어가고, 같은 세로줄의 먼 위아래는 아니다(2026-12-13)
  assert.ok(f.nearFantasyDoor(f.FANTASY_DOOR) && f.nearExit(f.FANTASY_EXIT));
  assert.ok(!f.nearFantasyDoor({x: 200, y: 600}) && !f.nearFantasyDoor({x: 200, y: 3000}));
  assert.ok(!f.nearExit({x: 5200, y: 500}) && !f.nearExit({x: 5200, y: 3300}));
  assert.ok(o.nearExit({x: 1200, y: 3460}));
});

test('선 안에 걸어서 닿는 자리가 있다', () => {
  const some = (map, r) => { for (let x = r.left; x <= r.right; x += 20) for (let y = r.top; y <= r.bottom; y += 10) if (map.walkable({x, y})) return true; return false; };
  assert.ok(some(world.VILLAGE, world.VILLAGE_GATES.office), '오피스 앞');
  assert.ok(some(world.VILLAGE, world.VILLAGE_GATES.medieval), '마을 아래');
  assert.ok(some(world.VILLAGE, world.VILLAGE_GATES.creator), '마을 오른쪽 끝(스튜디오)');
  // 길 가운데로 걸어서 아치까지 막힘 없이 간다(GAME-241 「문 가로막지 않게 치워주고」)
  for (let x = 3300; x <= 4100; x += 20) for (const y of [1420, 1470, 1520]) assert.ok(world.VILLAGE.walkable({x, y}), `동쪽 길 ${x},${y}`);
  assert.ok(some(o.OFFICE, o.OFFICE_EXIT_BAND), '오피스 입구');
  assert.ok(some(m.MEDIEVAL, m.MEDIEVAL_EXIT_BAND), '중세 위');
  const around = (p, r) => ({left: p.x - r, right: p.x + r, top: p.y - r, bottom: p.y + r});
  assert.ok(some(m.MEDIEVAL, around(f.FANTASY_DOOR, f.FANTASY_NEAR)), '중세 왼쪽 판타지 아치');
  assert.ok(some(f.FANTASY, around(f.FANTASY_EXIT, f.FANTASY_NEAR)), '판타지 오른쪽 아치');
});
