import test from 'node:test';
import assert from 'node:assert/strict';
import { canStand, casePath, caseStep, checkRoom, nearExit, nearStation, tapGoal } from '../lib/space/caseRoom.ts';
import { existsSync } from 'node:fs';
import { ANTIQUE_CELLAR, ANTIQUE_SHOP, CASE_FINE } from '../lib/space/caseRooms.ts';
const rooms = { ANTIQUE_SHOP, ANTIQUE_CELLAR };
for (const r of Object.values(rooms)) test(`${r.name}: 모든 자리에 걸어갈 수 있고 소품이 그림 안에 있다`, () => assert.deepEqual(checkRoom(r), []));
test('소품 번호가 겹치지 않는다', () => { const ids = Object.values(rooms).flatMap((r) => r.stations.flatMap((s) => s.things.map((t) => t.id))); assert.equal(new Set(ids).size, ids.length); });
test('막힌 곳은 지나가지 못하고 옆으로 미끄러진다', () => { const r = rooms.ANTIQUE_SHOP; assert.equal(canStand(r, { x: 200, y: 600 }), false); const p = caseStep(r, { x: 356, y: 600 }, -10, 5); assert.deepEqual(p, { x: 356, y: 605 }); });
test('각 자리에 서면 그 자리가 열린다', () => { for (const r of Object.values(rooms)) for (const s of r.stations) assert.equal(nearStation(r, s.at)?.id, s.id); });
test('방 그림과 자리별 그림 파일이 있다', () => { for (const r of Object.values(rooms)) { assert.ok(existsSync(`public${r.img}`), r.img); for (const [k, f] of Object.entries(CASE_FINE[r.id])) { assert.ok(r.stations.some((s) => s.id === k), k); assert.ok(existsSync(`public${f}`), f); } } });

// 손가락으로 하는 사람(2026-12-28 학생 「아이패드로 하니까 추리랑 학습이 안 되네」)
const walkTo = (r, from, to) => { let p = { ...from }; for (const g of casePath(r, p, to)) for (let i = 0; i < 2000 && Math.hypot(g.x - p.x, g.y - p.y) >= 6; i++) { const d = Math.hypot(g.x - p.x, g.y - p.y); p = caseStep(r, p, ((g.x - p.x) / d) * 4, ((g.y - p.y) / d) * 4); } return p; };
test('누르기만 해도 어느 자리에서든 나가는 곳과 모든 조사 자리에 간다', () => { for (const r of Object.values(rooms)) for (const a of [{ at: r.start }, ...r.stations]) { for (const s of r.stations) assert.equal(nearStation(r, walkTo(r, a.at, tapGoal(r, s.at)))?.id, s.id, `${r.id} ${s.name}`); for (const x of r.exits) assert.equal(nearExit(r, walkTo(r, a.at, tapGoal(r, x.at)))?.id, x.id, `${r.id} ${x.name}`); } });
