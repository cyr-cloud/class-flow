import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { airTrack, checkAir } from '../lib/live/air.ts';
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const push = 'a'.repeat(32);
test('방송 상태는 아는 칸만 담고, 모두 끄면 꺼진 것으로 본다', () => {
  assert.deepEqual(checkAir({ push, mic: 1, cam: 0, screen: 2, sound: 3, extra: 'x' }), { push, mic: 1, cam: 0, screen: 2, sound: 3 });
  assert.equal(checkAir({ push, mic: 0, cam: 0, screen: 0, sound: 0 }), null);
  assert.equal(checkAir(null), null);
  for (const bad of [{ push: '../x', mic: 1, cam: 0, screen: 0, sound: 0 }, { push, mic: -1, cam: 0, screen: 0, sound: 0 }, { push, mic: 1 }]) assert.throws(() => checkAir(bad));
});
test('보내기는 강사만, 받기는 지금 방송 중인 것만', () => {
  const r = read('app/api/live/[sessionId]/air/route.ts');
  assert.match(r, /isTeacherOf\(sessionId/); assert.match(r, /b\.do === "push" && role === "teacher"/);
  assert.match(r, /air\[x\.kind\] === x\.n/); assert.match(r, /sessionId: air\.push/);
  assert.equal(airTrack('sound', 4), 'air.sound.4');
});
test('화면 공유는 탭, 창, 전체 화면을 모두 고를 수 있다', () => {
  assert.match(read('components/lecture/LiveAir.tsx'), /"browser", "탭 하나"[\s\S]*"window", "창 하나"[\s\S]*"monitor", "전체 화면"/);
  assert.match(read('lib/space/callClient.ts'), /selfBrowserSurface: "include", surfaceSwitching: "include"/);
});
