import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// 얼굴 꾸미기(GAME-244, 2026-12-22 사용자 「그냥 피부말고 얼굴 꾸미기로 가자」 · 「내 모습칸에서 언제든 바꿀수잇게 만들어」)
// 정답 · DB는 공개 저장소에 두지 않는다(yuco-store). 그 폴더가 있는 PC에서만 맞춰 본다
const MIGRATION = join(process.env.YUCO_STORE ?? join(homedir(), 'Desktop', 'yuniqcoding', 'yuco-store'), 'server', 'supabase', 'migrations', '202612220010_face_deco.sql');
const MIGRATION_MORE = [join(MIGRATION, '..', '202612230020_small_moles.sql'), join(MIGRATION, '..', '202612230600_face_props.sql'), join(MIGRATION, '..', '202612290160_night_goods.sql'), join(MIGRATION, '..', '202701021000_golmok_lights.sql'), join(MIGRATION, '..', '202701022300_golmok_stamp_boards.sql')];

test('꾸미기 목록: 그림이 모두 있고, 값은 얼굴 10 · 모자와 귀 30(질문지 「모두 발자국」), 동물 귀는 띠 없는 것만', async () => {
  const { DECO_ITEMS } = await import('../lib/space/decoList.ts');
  assert.equal(new Set(DECO_ITEMS.map((d) => d.id)).size, DECO_ITEMS.length);
  for (const d of DECO_ITEMS) {
    assert.ok(existsSync(new URL(`../public/space/deco/${d.id}.webp`, import.meta.url)), `${d.id} 그림`);
    assert.equal(d.price, d.group === 'head' || d.group === 'ear' || d.group === 'tail' ? 30 : d.group === 'prop' ? 20 : 10, `${d.id} 값`);
  }
  assert.equal(DECO_ITEMS.filter((d) => d.group === 'ear').length, 10);
  assert.ok(!DECO_ITEMS.some((d) => d.id.startsWith('ears-')), '띠 있는 귀(ears-*)는 넣지 않는다');
});

test('DB 목록과 값이 앱과 같다(DB 파일이 이 PC에 있을 때만)', { skip: !existsSync(MIGRATION) }, async () => {
  const { DECO_ITEMS } = await import('../lib/space/decoList.ts');
  const sql = [MIGRATION, ...MIGRATION_MORE].map((f) => readFileSync(f, 'utf8')).join('\n');
  const rows = [...sql.matchAll(/\('([a-z0-9-]+)', (\d+)\)/g)].map((m) => [m[1], Number(m[2])]);
  const key = (a) => [...a].sort((x, y) => (x[0] < y[0] ? -1 : 1));
  assert.deepEqual(key(rows), key(DECO_ITEMS.map((d) => [d.id, d.price])));
});

test('붙인 값: 8개까지, 모르는 꾸미기 · 범위 밖 값은 버린다, 마을 서버의 모양 검사와 맞는다', async () => {
  const { encodeDeco, decodeDeco, DECO_MAX } = await import('../lib/space/decoList.ts');
  const one = { id: 'star', x: 75, y: 45, s: 35, r: -10 };
  assert.equal(encodeDeco([one]), 'star:75:45:35:-10');
  assert.deepEqual(decodeDeco('star:75:45:35:-10'), [one]);
  assert.deepEqual(decodeDeco('rocket:0:0:30:0,star:999:0:30:0,star:0:0:5:0,heart:0:0:30:0'), [{ id: 'heart', x: 0, y: 0, s: 30, r: 0 }]);
  assert.equal(decodeDeco(Array(12).fill('star:0:0:30:0').join(',')).length, DECO_MAX);
  assert.equal(encodeDeco([{ id: 'star', x: 1000, y: -1000, s: 1, r: 500 }]), 'star:400:-400:10:180');
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  assert.ok(server.includes('(,${DECO_PART}){0,7}$'), '마을 서버도 8개까지');
});

test('눈 찾기: 흰 눈 두 개를 찾고, 없으면 null(평균 자리로 대신)', async () => {
  const { findEyes, eyesFor } = await import('../lib/space/decoEyes.ts');
  const w = 100, h = 100, px = new Uint8ClampedArray(w * h * 4);
  for (let y = 10; y < 100; y++) for (let x = 20; x < 80; x++) { const i = (y * w + x) * 4; px[i] = 220; px[i + 1] = 170; px[i + 2] = 140; px[i + 3] = 255; }
  assert.equal(findEyes(px, w, h), null);
  for (const cx of [38, 62]) for (let y = 38; y < 42; y++) for (let x = cx - 2; x < cx + 2; x++) { const i = (y * w + x) * 4; px[i] = px[i + 1] = px[i + 2] = 250; }
  const e = findEyes(px, w, h);
  assert.ok(e && Math.abs(e.cx - 0.495) < 0.02 && Math.abs(e.cy - 0.395) < 0.02 && Math.abs(e.d - 0.24) < 0.02, JSON.stringify(e));
  const sit = eyesFor(e, 'sit');
  assert.ok(sit.cy > e.cy && sit.d === e.d, '앉으면 눈이 내려간다');
});

test('마을은 서기 · 앞으로 걷기 · 앉기 · 바닥 · 뒷모습 그림에 꾸미기 층을 두고 옆모습 · 춤에는 두지 않는다. 뒷모습은 귀 · 모자만(GAME-305)', async () => {
  const deco = readFileSync(new URL('../components/space/DecoLayer.tsx', import.meta.url), 'utf8');
  const motions = [...deco.matchAll(/motion="(\w+)"/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(motions)].sort(), ['back', 'floor', 'front', 'side', 'sit', 'stand'], '옆모습에는 꼬리만');
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.match(room, /DECO_CLASSES = \{ stand: styles\.stand, front: styles\.front, sit: styles\.sitting, floor: styles\.onFloor, ride: styles\.rider, back: styles\.backward, backStand: styles\.backStand, walk: styles\.walk \}/);
  const { DECO_ITEMS, DECO_BACK_DRAWN, decoBackImage } = await import('../lib/space/decoList.ts');
  for (const d of DECO_ITEMS) assert.equal(!!decoBackImage(d.id), d.group === 'ear' || d.group === 'head' || d.group === 'tail', d.id);
  for (const id of DECO_BACK_DRAWN) assert.ok(existsSync(new URL(`../public/space/deco/back/${id}.webp`, import.meta.url)), id);
  // 다 자란 펫을 탄 그림에도 꾸미기가 붙는다(2026-12-28)
  assert.equal((room.match(/hasRide=\{/g) ?? []).length, 4, '뒤 · 앞 꾸미기, 얼굴 낙서, 스킬 눈 효과');
  const css = readFileSync(new URL('../components/space/SpaceRoom.module.css', import.meta.url), 'utf8');
  assert.match(css, /\.body \.rider img \{ display: block !important; \}/);
  assert.match(room, /spirit, title, deco \}\) => \(\{[^}]*\bdeco \}/, 'sync가 deco를 넘긴다');
});

test('귀 · 모자는 캐릭터의 머리 윗선을 따라간다(GAME-310): 낮은 머리에서는 내려오고 높은 머리에서는 올라간다', async () => {
  const { headLift } = await import('../lib/space/decoList.ts');
  assert.ok(headLift('ear-cat', { ear: 76, head: 118 }) > 30, '머리가 낮으면 아래로');
  assert.ok(headLift('ear-cat', { ear: 181, head: 197 }) < -50, '머리가 높으면 위로');
  assert.ok(Math.abs(headLift('hat-frog', { ear: 154, head: 190 })) < Math.abs(headLift('hat-crown', { ear: 154, head: 190 })), '눌러쓰는 모자는 덜 움직인다');
  assert.equal(headLift('star', { ear: 76, head: 118 }), 0, '얼굴에 붙이는 것은 그대로');
  assert.equal(headLift('ear-cat', {}), 0, '못 재면 원래 자리');
  const { findEyes } = await import('../lib/space/decoEyes.ts');
  // 100x100: 머리(20줄부터), 위쪽 흰 머리카락 두 덩이, 아래쪽 진짜 눈 두 덩이
  const px = new Uint8ClampedArray(100 * 100 * 4), dot = (x, y, c) => px.set([c, c, c, 255], (y * 100 + x) * 4);
  for (let y = 10; y < 95; y++) for (let x = 15; x < 85; x++) dot(x, y, 90);
  for (let y = 13; y < 17; y++) for (let x = 0; x < 6; x++) { dot(36 + x, y, 250); dot(58 + x, y, 250); }
  for (let y = 40; y < 43; y++) for (let x = 0; x < 4; x++) { dot(38 + x, y, 250); dot(58 + x, y, 250); }
  const e = findEyes(px, 100, 100);
  assert.ok(Math.abs(e.cy - 0.41) < 0.02, '흰 머리카락이 아니라 눈을 고른다'); assert.ok(e.ear > 100 && e.head > 100);
  const look = readFileSync(new URL('../components/space/LookDialog.tsx', import.meta.url), 'utf8');
  assert.match(look, /<DecoEditor stand=\{picked \? pictureOf\(picked\)/, '꾸미기 탭은 고른 캐릭터를 보여 준다');
});
