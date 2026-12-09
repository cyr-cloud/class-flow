import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FEED_PRICE, MAX_STAGE, PETS, PET_STAGES, petWidth, nearFeed, parsePetTag, petFile, petImage, petTag, PET_RIDE_FILES, RIDE_SEAT, rideFile } from '../lib/space/pets.ts';
import { MEDIEVAL } from '../lib/space/medieval.ts';

test('드래곤 진화: 다섯 단계(4 비행), 영양제 100발자국, 단계마다 커진다', () => {
  assert.deepEqual([...PET_STAGES], ['아기', '꼬마', '청소년', '성인', '비행']);
  assert.equal(MAX_STAGE, 4); assert.equal(FEED_PRICE, 100);
  // 진화할수록 같은 크기만큼 커지고, 성인은 탈 때 폭과 같다(2026-12-09)
  for (const p of PETS) {
    const w = [0, 1, 2, 3].map((st) => petWidth(p.id, st));
    assert.equal(w[0], 64); assert.equal(w[3], RIDE_SEAT[p.id].w);
    const d = w.slice(1).map((v, i) => v - w[i]);
    for (const x of d) assert.ok(Math.abs(x - d[0]) <= 1, `${p.id} ${w}`);
  }
  assert.deepEqual(PETS.map((p) => p.name), ['은방울', '솜사탕', '새싹이', '불꽃이', '통통이', '링링이']);
});

test('입장권 펫 값: 아기는 이름만, 그 위는 끝에 단계 숫자, 이상한 값은 버린다', () => {
  assert.equal(petTag('mars', 0), 'mars'); assert.equal(petTag('mars', 3), 'mars3');
  assert.deepEqual(parsePetTag('mars3'), { id: 'mars', stage: 3 });
  assert.deepEqual(parsePetTag('venus'), { id: 'venus', stage: 0 });
  for (const bad of ['', undefined, 'mars5', 'pluto', 'mars33', 'Mars']) assert.equal(parsePetTag(bad), null, String(bad));
  // 마을 서버(space.mjs)가 받는 모양과 같다
  for (const p of PETS) for (let s = 0; s <= MAX_STAGE; s++) assert.match(petTag(p.id, s), /^[a-z]{1,12}[0-4]?$/);
});

test('단계 그림이 아직 없으면 아래 단계 그림을 쓴다', () => {
  assert.equal(petFile('w', 'mars', 2), 'pet-w-mars-2'); assert.equal(petFile('w', 'mars'), 'pet-w-mars');
  const images = { 'pet-stand-mars': 'a', 'pet-stand-mars-1': 'b' };
  assert.equal(petImage(images, 'stand', 'mars', 3), 'b');
  assert.equal(petImage(images, 'stand', 'mars', 0), 'a');
  assert.equal(petImage(images, 'puff', 'mars', 3), undefined);
});

test('영양제 노점: 노점 바로 앞에서만 열리고, 그 자리는 걸어 들어갈 수 있다', () => {
  assert.ok(nearFeed({ x: 3850, y: 1840 })); assert.ok(!nearFeed({ x: 3850, y: 2080 })); assert.ok(!nearFeed({ x: 4150, y: 1800 }));
  assert.ok(MEDIEVAL.walkable({ x: 3850, y: 1840 }) && MEDIEVAL.walkable({ x: 3700, y: 1820 }));
});

test('관리자 드래곤 테스트: 고른 단계를 탭에 기억해 입장 요청에 싣는다', async () => {
  const store = new Map();
  globalThis.sessionStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  const { joinPayload, readTestPet, writeTestPet } = await import('../lib/space/petTest.ts');
  assert.deepEqual(joinPayload(), {});
  writeTestPet('mars3'); assert.equal(readTestPet(), 'mars3'); assert.deepEqual(joinPayload(), { testPet: 'mars3' });
  writeTestPet('dragon9'); assert.equal(readTestPet(), '', '잘못된 값은 지운다');
  store.set('space:testPet', 'zzz'); assert.equal(readTestPet(), '', '저장된 값도 다시 확인한다');
  writeTestPet('saturn'); writeTestPet(''); assert.deepEqual(joinPayload(), {});
  delete globalThis.sessionStorage;
});

test('탈 때 그림: 드래곤마다 안장 단 걷기·서기 그림, 안장 자리는 그림 안, 탈 때 폭은 성인보다 크거나 같다', () => {
  assert.equal(rideFile('venus'), 'pet-ride-venus');
  assert.equal(rideFile('venus', true), 'pet-ridestand-venus');
  assert.equal(PET_RIDE_FILES.length, PETS.length * 2);
  for (const p of PETS) {
    const s = RIDE_SEAT[p.id];
    assert.ok(s && s.x > 0 && s.x < 1 && s.y > 0 && s.y < 1, p.id);
  }
});

test('뿜기 그림 배율: 없으면 1, 있으면 1~1.3', async () => {
  const { puffScale, PUFF_SCALE } = await import('../lib/space/pets.ts');
  assert.equal(puffScale('earth', 3), 1);
  assert.equal(puffScale('mars', 3), PUFF_SCALE['mars-3']);
  for (const v of Object.values(PUFF_SCALE)) assert.ok(v > 1 && v < 1.3);
});

test('비행 단계(GAME-141): 태그 mars4, 크기·뿜기는 성인과 같다', async () => {
  const { parsePetTag, petTag, petWidth, puffScale, MAX_STAGE, ADULT_STAGE, FLY_STAGE, PET_STAGES, RIDE_SEAT } = await import('../lib/space/pets.ts');
  assert.equal(MAX_STAGE, 4); assert.equal(FLY_STAGE, 4); assert.equal(ADULT_STAGE, 3); assert.equal(PET_STAGES[4], '비행');
  assert.deepEqual(parsePetTag(petTag('mars', 4)), { id: 'mars', stage: 4 });
  assert.equal(parsePetTag('mars5'), null);
  assert.equal(petWidth('mars', 4), RIDE_SEAT.mars.w);
  assert.equal(puffScale('mars', 4), puffScale('mars', 3));
});
