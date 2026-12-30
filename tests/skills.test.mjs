import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const S = await import('../lib/space/skills.ts');
const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');

test('전설 스킬(GAME-326): 캐릭터 번호와 쉬는 시간이 마을 서버와 같다', () => {
  assert.deepEqual(server.match(/SKILL_CHARS = new Set\(\[([\d, ]+)\]\)/)[1].split(',').map(Number), Object.keys(S.SKILLS).map(Number));
  assert.equal(Number(server.match(/SKILL_REST = ([\d_]+)/)[1].replaceAll('_', '')), S.SKILL_REST);
});
test('구미호: 가까운 사람만, 같은 사람은 1분에 한 번 반한다', () => {
  const fox = { pid: 'f', x: 0, y: 0 }, all = [fox, { pid: 'a', x: 100, y: 0 }, { pid: 'b', x: 400, y: 0 }], last = new Map();
  assert.deepEqual(S.charmed([fox], all, last, 0), ['a']);
  assert.deepEqual(S.charmed([fox], all, last, 59_000), []);
  assert.deepEqual(S.charmed([fox], all, last, 60_000), ['a']);
});
test('가까운 사람은 여덟 명까지, 가까운 순서로', () => {
  const all = Array.from({ length: 12 }, (_, i) => ({ pid: `p${i}`, x: 120 - i * 10, y: 0 }));
  const near = S.nearOf({ pid: 'me', x: 0, y: 0 }, all, 300);
  assert.equal(near.length, 8); assert.equal(near[0].pid, 'p11');
});
