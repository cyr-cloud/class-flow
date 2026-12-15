// 오방신수(GAME-188): 입장권 값 읽기 · 각성 · 그림 파일 · 안장 자리
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { parsePetTag, RIDE_SEAT, ADULT_STAGE } from '../lib/space/pets.ts';
import { GUARDIANS, GUARDIAN_FILES, awakeOf, guardianFor } from '../lib/space/guardians.ts';

test('신수 값은 늘 성인 단계이고 끝 숫자는 각성 ★다', () => {
  assert.deepEqual(parsePetTag('jujak2'), { id: 'jujak', stage: ADULT_STAGE, awake: 2 });
  assert.deepEqual(parsePetTag('hyeonmu'), { id: 'hyeonmu', stage: ADULT_STAGE, awake: 1 });
  assert.equal(parsePetTag('baekho4')?.awake, 3);
  assert.deepEqual(parsePetTag('mars3'), { id: 'mars', stage: 3 });
});

test('각성은 600분 ★2, 1800분 ★3 (DB guardian_awake와 같다)', () => {
  assert.deepEqual([0, 599, 600, 1799, 1800, 99999].map(awakeOf), [1, 1, 2, 2, 3, 3]);
});

test('정령 다섯에 신수가 하나씩, 그림과 안장 자리가 다 있다', () => {
  assert.deepEqual(GUARDIANS.map((g) => guardianFor(g.element)?.id), GUARDIANS.map((g) => g.id));
  assert.equal(new Set(GUARDIANS.map((g) => g.element)).size, 5);
  for (const g of GUARDIANS) assert.ok(RIDE_SEAT[g.id], g.id);
  for (const url of Object.values(GUARDIAN_FILES)) assert.ok(existsSync(`public${url}`), url);
});

test("★3 축하 표: 마을 서버가 받는 char 길이(30자) 안이고 문양 그림이 있다", async () => {
  const { GUARDIANS, GUARDIAN_LUCKY, guardianCrest } = await import("../lib/space/guardians.ts");
  const { existsSync } = await import("node:fs");
  for (const g of GUARDIANS) {
    assert.ok(`${GUARDIAN_LUCKY}${g.id}`.length <= 30);
    assert.ok(existsSync(new URL(`../public${guardianCrest(g.element)}`, import.meta.url)), g.element);
  }
});
