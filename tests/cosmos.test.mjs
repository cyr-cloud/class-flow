import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../lib/space/cosmos.ts';
import { GOLMOK, nearGolmokExit } from '../lib/space/golmok.ts';
import { openSpaces } from '../lib/characters/model.ts';
import { drift, FEELS } from '../lib/space/drift.ts';
import * as S from '../chat-server/space.mjs';

test('우주 연구소의 문과 넓이가 마을 서버와 같다', () => {
  for (const k of ['COSMOS_AREA', 'COSMOS_DOOR', 'COSMOS_START', 'COSMOS_EXIT', 'COSMOS_OUTSIDE']) assert.deepEqual(C[k], S[k], k);
  assert.deepEqual(C.COSMOS_DOOR_BAND, S.GATE_BANDS.cosmos.doorBand); assert.deepEqual(C.COSMOS_EXIT_BAND, S.GATE_BANDS.cosmos.exitBand); assert.equal(S.parentOf('cosmos'), 'golmok');
});
test('문, 시작 자리, 시설 앞에 설 수 있고 골목 문은 다른 문과 겹치지 않는다', () => {
  for (const p of [C.COSMOS_START, C.COSMOS_EXIT, ...C.COSMOS_SPOTS]) assert.ok(C.COSMOS.walkable(p), JSON.stringify(p));
  assert.ok(C.nearCosmosExit(C.COSMOS_EXIT)); assert.ok(!C.nearCosmosExit(C.COSMOS_START));
  for (const p of [C.COSMOS_DOOR, C.COSMOS_OUTSIDE]) { assert.ok(GOLMOK.walkable(p)); assert.ok(!nearGolmokExit(p)); }
  assert.ok(C.nearCosmosDoor(C.COSMOS_DOOR)); assert.ok(!C.nearCosmosDoor(C.COSMOS_OUTSIDE));
});
test('시작 자리에서 모든 시설과 앉을 자리까지 갈 수 있고 자리는 45개 이상이다', () => {
  const seen = new Set(), q = [[900, 2240]], K = 20;
  while (q.length) { const [x, y] = q.pop(), k = `${x},${y}`; if (seen.has(k) || !C.COSMOS.walkable({ x, y })) continue; seen.add(k); q.push([x + K, y], [x - K, y], [x, y + K], [x, y - K]); }
  const near = (p, r) => { for (let x = Math.round((p.x - r) / K) * K; x <= p.x + r; x += K) for (let y = Math.round((p.y - r) / K) * K; y <= p.y + r; y += K) if (seen.has(`${x},${y}`)) return true; return false; };
  for (const p of C.COSMOS_SPOTS) assert.ok(near(p, 40), p.id);
  assert.ok(C.COSMOS.seats.length >= 45, String(C.COSMOS.seats.length)); for (const p of C.COSMOS.seats) assert.ok(near(p, 80), JSON.stringify(p));
});
test('물건끼리 밑동이 겹치지 않는다', () => {
  const b = C.COSMOS.props.filter((p) => p.block);
  for (let i = 0; i < b.length; i++) for (let j = i + 1; j < b.length; j++) { const p = b[i].block, q = b[j].block; assert.ok(!(p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom), `${b[i].kind} ${b[i].x} / ${b[j].kind} ${b[j].x}`); }
});
test('떠다니다 벽에 닿아도 갑판 밖으로 나가지 않는다', () => {
  for (const [x, y] of [[-510, 0], [510, 0], [0, 510], [0, -510], [-360, 360], [360, 360]]) {
    const p = { ...C.COSMOS_START, vx: 0, vy: 0 };
    for (let i = 0; i < 1500; i++) { drift(p, { x, y }, 1 / 30, FEELS.mid, (a, b) => C.COSMOS.walkable({ x: a, y: b })); assert.ok(C.COSMOS.walkable(p)); }
  }
});
test('만드는 동안 학생에게는 열리지 않는다', () => { assert.ok(!openSpaces([{ id: 81, collection: '우주 연구소', g: '기본' }], [81]).includes('cosmos')); });
