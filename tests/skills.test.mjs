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
test('옆 사람에게 씌우는 것: 선글라스는 쓴 사람도, 나머지는 걸린 사람만. 그림이 모두 있다', async () => {
  const { decodeDeco, DECO_ITEMS } = await import('../lib/space/decoList.ts');
  assert.equal(S.wearsFx('solve', true), true);
  for (const k of ['blade', 'charm', 'roses', 'frog', 'sepia', 'nose']) { assert.equal(S.wearsFx(k, true), false); assert.equal(S.wearsFx(k, false), true); }
  for (const text of Object.values(S.EYES_OF)) assert.equal(decodeDeco(text).length, text.split(',').length, text);
  for (const text of Object.values(S.EYES_OF)) for (const d of decodeDeco(text)) readFileSync(new URL(`../public/space/deco/${d.id}.webp`, import.meta.url));
  assert.ok(!DECO_ITEMS.some((d) => d.id === 'fx-x'), 'X 눈은 상점에 없다');
  assert.equal(S.echoOf('안녕'), '👑 안녕'); assert.equal(S.echoOf('가'.repeat(60)).length, 44);
});
test('가까운 사람은 여덟 명까지, 가까운 순서로', () => {
  const all = Array.from({ length: 12 }, (_, i) => ({ pid: `p${i}`, x: 120 - i * 10, y: 0 }));
  const near = S.nearOf({ pid: 'me', x: 0, y: 0 }, all, 300);
  assert.equal(near.length, 8); assert.equal(near[0].pid, 'p11');
});
test('스킬 동작 그림: 스킬이 있는 캐릭터가 가진 옷마다 하나씩', async () => {
  const { SKILL_POSES, SEASONS, JOB_IDS, skillPath } = await import('../lib/characters/model.ts');
  assert.deepEqual(Object.keys(SKILL_POSES), Object.keys(S.SKILLS));
  for (const [id, looks] of Object.entries(SKILL_POSES)) assert.deepEqual([...looks].sort(), ['', ...(JOB_IDS.includes(+id) ? ['job'] : []), ...SEASONS.filter((s) => s.ids.includes(+id)).map((s) => s.costume)].sort(), id);
  assert.equal(skillPath(116), 'skill/116.webp'); assert.equal(skillPath(32, 'nightmarket2026'), 'nightmarket2026/skill/032.webp');
});
test('걸린 사람이 하는 말: 같은 수면 모두 같고, 가게 간판에는 이름이 들어간다', () => {
  assert.equal(S.sayOf('alibi', 'p1', '하늘', 7), S.sayOf('alibi', 'p1', '하늘', 7));
  assert.notEqual(S.sayOf('story', 'p1', '하늘', 1), S.sayOf('story', 'p1', '하늘', 2));
  assert.equal(S.sayOf('shop', 'p1', '하늘', 0), '하늘네 가게'); assert.equal(S.sayOf('shop', 'p1', '가나다라마바사아자차', 0), '가나다라마바사아네 가게');
  assert.equal(S.sayOf('film', 'p1', '하늘', 0), undefined);
});
test('희귀 스킬(GAME-333): 한 사람에게만 걸리고, 번호와 거리가 마을 서버와 같다', () => {
  const one = Object.entries(S.SKILLS).filter(([, s]) => s.one);
  assert.deepEqual(server.match(/SKILL_ONE = new Set\(\[([\d, ]+)\]\)/)[1].split(',').map(Number), one.map(([id]) => Number(id)));
  for (const [id, s] of one) { assert.equal(s.max, 1, id); assert.equal(s.near, Number(server.match(/SKILL_ONE_NEAR = (\d+)/)[1]), id); assert.match(s.how, /가장 가까운 한 사람/); assert.ok(S.SIGNS[s.kind], id); }
  assert.equal(S.sayOf('portrait', 'p', '하늘', 0), '하늘의 초상화');
});
