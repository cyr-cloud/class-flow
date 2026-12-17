import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BUCKETS, SIGN_KEEP, SIGN_MAX_AGE, SIGN_TTL, split, stableSigned } from '../lib/characters/signed.ts';

// 그림 주소 고정(PERF-01): 주소가 바뀌면 브라우저가 그림을 다시 받는다

const paths = Array.from({ length: 2400 }, (_, i) => `job/${i}/stand.webp`);
let n = 0;
const sign = async (g) => g.map((p) => [p, `https://s/${p}?token=${++n}`]);
const store = () => { const m = new Map(); return { m, shared: async (key, make) => { const k = key.join('|'); if (!m.has(k)) m.set(k, await make()); return m.get(k); } }; };

test('묶음: 같은 경로는 언제나 같은 묶음, 한 번에 서명할 수 있는 크기', () => {
  const a = split(paths), b = split([...paths].reverse());
  assert.deepEqual(a, b);
  assert.equal(a.length, BUCKETS);
  assert.equal(a.flat().length, 2400);
  assert.ok(Math.max(...a.map((g) => g.length)) < 500);
  assert.equal(split(['x', 'x', 'y']).flat().length, 2, '겹친 경로는 한 번만');
});

test('다른 서버가 불러도 같은 주소를 받는다', async () => {
  const s = store();
  const one = new Map(await stableSigned(paths, sign, s.shared));
  const two = new Map(await stableSigned(paths, sign, s.shared));
  assert.equal(one.size, 2400);
  for (const p of paths) assert.equal(one.get(p), two.get(p));
});

test('그림을 하나 더하면 그 그림이 든 묶음만 주소가 바뀐다', async () => {
  const s = store();
  const before = new Map(await stableSigned(paths, sign, s.shared));
  const after = new Map(await stableSigned([...paths, 'space/new.webp'], sign, s.shared));
  const changed = paths.filter((p) => before.get(p) !== after.get(p)).length;
  assert.ok(after.get('space/new.webp'));
  assert.ok(changed > 0 && changed < 2400 / BUCKETS * 2, `바뀐 주소 ${changed}개`);
});

test('낡은 주소(7일 넘음)는 쓰지 않고 새로 서명한다', async () => {
  const s = store();
  const old = new Map(await stableSigned(paths, sign, s.shared));
  const later = new Map(await stableSigned(paths, sign, s.shared, Date.now() + SIGN_MAX_AGE + 1000));
  assert.notEqual(old.get(paths[0]), later.get(paths[0]));
  assert.ok(SIGN_KEEP * 1000 < SIGN_MAX_AGE && SIGN_MAX_AGE < SIGN_TTL * 1000, '새로 만드는 때 < 버리는 때 < 주소 수명');
});

test('같이 쓰는 저장소가 고장 나도 주소는 나온다', async () => {
  const got = await stableSigned(paths.slice(0, 50), sign, async () => { throw new Error('down'); });
  assert.equal(got.length, 50);
});

test('저장소에 없는 그림은 빠진 채로 열리고, 나중에 올라오면 그것만 더해진다(운영에서 503이 났던 원인)', async () => {
  const s = store(), some = paths.slice(0, 200), gone = new Set([some[3], some[77]]);
  const partial = async (g) => (await sign(g)).filter(([p]) => !gone.has(p));
  const first = new Map(await stableSigned(some, partial, s.shared));
  assert.equal(first.size, 198);
  const again = new Map(await stableSigned(some, partial, s.shared));
  for (const [p, u] of first) assert.equal(again.get(p), u, '빠진 그림이 있어도 나머지 주소는 그대로');
  gone.clear();
  const later = new Map(await stableSigned(some, partial, s.shared));
  assert.equal(later.size, 200);
  for (const [p, u] of first) assert.equal(later.get(p), u);
});

test('서명이 실패하면 던진다(빠진 채로 굳지 않게)', async () => {
  await assert.rejects(stableSigned(['a'], async () => { throw new Error('x'); }, store().shared));
});
