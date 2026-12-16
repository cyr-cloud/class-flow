import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 오방신수의 집 그림도 다른 건물처럼 눌러서 연다(2026-12-16). 이름표·E 진입은 그대로
test('오방신수의 집(ghouse)은 눌러서 여는 건물 목록에 있다', () => {
  const src = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  const list = src.slice(src.indexOf('function propOpen('), src.indexOf('function speak('));
  assert.match(list, /p\.kind === "ghouse"\) return \{ title: "[^"]+", go: \(\) => setGuardianOpen\(true\) \}/);
  assert.match(src, /openStand\("guardian"\); \}\}>🐉 오방신수의 집<\/button>/); // 이름표 그대로
  assert.match(src, /nearGuardianHouse\(mine\) \? "guardian"/); // E 그대로
});
