import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROOM_SPLITS, ROOM_START, roomFloor, roomMap, roomWalls} from '../lib/space/houseRoom.ts';
import {clampPlace, splitHit} from '../lib/space/roomDecor.ts';
import {FURNITURE, furnitureOf} from '../lib/space/furniture.ts';
import {findPath, clearLine} from '../lib/space/path.ts';

// 2026-12-21 방 나누기: 아파트 평면도식(사용자 「진짜 아파트나 구조도 형식 참고해서」 → 「이대로 만들기」)
test('방 수는 등급마다 1 · 2 · 4 · 5 · 6이고 사이 벽은 바닥 안에 있다', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((g) => ROOM_SPLITS[g].rooms.length), [1, 2, 4, 5, 6]);
  for (const g of [2, 3, 4, 5]) {
    const f = roomFloor(g);
    for (const w of roomWalls(g)) assert.ok(w.left >= f.left && w.right <= f.right && w.top >= f.top && w.bottom <= f.bottom, `${g}등급`);
  }
});

test('문 앞에서 모든 방 가운데까지 걸어갈 수 있다(통로로)', () => {
  for (const g of [1, 2, 3, 4, 5]) {
    const m = roomMap(g), f = roomFloor(g), ok = (p) => m.walkable(p);
    for (const [name, rx, ry] of ROOM_SPLITS[g].rooms) {
      const to = {x: f.left + rx, y: f.top + ry};
      assert.ok(m.walkable(to), `${g}등급 ${name} 가운데`);
      const pts = findPath(ROOM_START, to, ok, m.area);
      assert.ok(pts, `${g}등급 ${name}`);
      let at = ROOM_START;
      for (const p of pts) { assert.ok(clearLine(at, p, ok), `${g}등급 ${name}`); at = p; }
      assert.ok(Math.hypot(at.x - to.x, at.y - to.y) < 1);
    }
  }
});

test('가구는 사이 벽 위에 놓이지 않고 옆으로 비켜 놓인다', () => {
  const floors = FURNITURE.filter((f) => f.place !== 'wall');
  for (const g of [2, 3, 4, 5]) for (const w of roomWalls(g)) {
    const cx = (w.left + w.right) / 2, cy = (w.top + w.bottom) / 2 + 20;
    for (const f of floors) {
      const p = clampPlace(f, g, cx, cy);
      assert.equal(splitHit(f, g, p.x, p.y), null, `${g}등급 ${f.id} → ${JSON.stringify(p)}`);
    }
  }
});

test('세로 벽 머리 앞 뒷벽에 건 벽 장식도 비켜 놓는다', () => {
  const art = FURNITURE.filter((f) => f.place === 'wall');
  for (const g of [2, 3, 4, 5]) {
    const f0 = roomFloor(g);
    for (const w of roomWalls(g).filter((w) => w.dir === 'v' && w.top === f0.top)) for (const f of art) {
      const p = clampPlace(f, g, (w.left + w.right) / 2, f0.top);
      assert.equal(splitHit(f, g, p.x, p.y), null, `${g}등급 ${f.id}`);
    }
  }
});

test('유코 집(3등급 요정 숲 28개) 중 사이 벽에 걸리는 가구', () => {
  const L = JSON.parse(readFileSync(new URL('../docs/sql/20261220_yuko_f3_forest.json', import.meta.url), 'utf8'));
  const list = (L.items ?? L).map((p) => (Array.isArray(p) ? {item: p[0], x: p[1], y: p[2]} : p));
  const hit = list.filter((p) => splitHit(furnitureOf(p.item), 3, p.x, p.y)).map((p) => p.item);
  console.log('벽에 걸림:', hit);
  assert.ok(hit.length <= 6);
});
