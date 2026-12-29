import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

// 야시장 꾸미기 · 탈것 천막(GAME-307)과 야시장 시간 모두 입장(GAME-308)
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
test('탈것: 그림 · 앉는 자리 · 흔적이 모두 있고, 입장권 값은 마을 서버의 모양 검사와 맞는다', async () => {
  const { VEHICLES, VEHICLE_FILES, TRAILS } = await import('../lib/space/vehicles.ts');
  const { parsePetTag, petImage, petName, RIDE_SEAT, ADULT_STAGE } = await import('../lib/space/pets.ts');
  assert.equal(VEHICLES.length, 3);
  for (const v of VEHICLES) {
    assert.match(v.id, /^[a-z]{1,12}[0-4]?$/); assert.deepEqual(parsePetTag(v.id), { id: v.id, stage: ADULT_STAGE });
    assert.ok(RIDE_SEAT[v.id] && VEHICLE_FILES[`pet-ride-${v.id}`] && VEHICLE_FILES[`pet-ridestand-${v.id}`]);
    assert.equal(petName(v.id), v.name); assert.equal(petImage({}, 'puff', v.id, 3), undefined, '뿜기 그림은 없다');
    for (const p of [petImage({}, 'stand', v.id, 3), ...TRAILS[v.id].pics]) assert.ok(existsSync(new URL(`../public${p}`, import.meta.url)), p);
  }
  assert.equal(parsePetTag('cloud3'), null); assert.equal(parsePetTag('mars3').id, 'mars');
});
test('파는 천막은 셋, 앞에 서면 그 천막이 열리고, 진열 그림이 있다. 여는 시간은 마을 서버와 같다', async () => {
  const { NIGHT_STALLS, STALL_GOODS, nearNightStall, nightMarketOn, GOLMOK } = await import('../lib/space/golmok.ts');
  const { marketOn } = await import('../chat-server/space.mjs');
  for (const [k, s] of Object.entries(NIGHT_STALLS)) { assert.equal(nearNightStall(s), k); assert.equal(GOLMOK.props.find((p) => p.kind === s.kind)?.x, s.x); }
  assert.equal(nearNightStall({ x: 441, y: 3235 }), null, '학생 천막은 아직');
  for (const g of Object.values(STALL_GOODS).flat()) assert.ok(existsSync(new URL(`../public${g.src}`, import.meta.url)), g.src);
  for (let h = 0; h < 24 * 7; h++) { const t = Date.parse('2027-01-01T00:30:00+09:00') + h * 3600000; assert.equal(marketOn(t), nightMarketOn(new Date(t)), new Date(t).toISOString()); }
});
test('학생에게 열기 전에는 관리자만 본다', async () => {
  const { nightGoodsOpen, NIGHT_GOODS_FROM, NIGHT_DECOS } = await import('../lib/space/vehicles.ts');
  if (NIGHT_GOODS_FROM === null) assert.equal(nightGoodsOpen(Date.parse('2030-01-01')), false);
  assert.equal(NIGHT_DECOS.length, 3);
});
test('마을 화면: 탈것은 탈 때만 보이고, 야시장 가기 버튼은 열린 동안만', () => {
  const room = read('components/space/SpaceRoom.tsx');
  assert.match(room, /isVehicle\(tag\?\.id\) && \(p\.walk \|\| p\.sit \|\| p\.focus\)\) return null/);
  assert.match(room, /gmNight && goodsOpen\(\) && where !== "golmok"[^\n]*야시장 가기/);
  assert.match(read('components/space/RideTrails.tsx'), /prefers-reduced-motion/);
});
const SQL = join(process.env.YUCO_STORE ?? join(homedir(), 'Desktop', 'yuniqcoding', 'yuco-store'), 'server', 'supabase', 'migrations', '202612290160_night_goods.sql');
test('DB에 나온 물건이 앱에도 있다(DB 파일이 이 PC에 있을 때만)', { skip: !existsSync(SQL) }, async () => {
  const { isVehicle } = await import('../lib/space/vehicles.ts'); const { decoItem } = await import('../lib/space/decoList.ts');
  const rows = [...readFileSync(SQL, 'utf8').matchAll(/\('(deco|ride)', '([a-z-]+)', (\d+), (\d+)/g)]; assert.equal(rows.length, 6);
  for (const [, kind, id, price, now] of rows) { assert.equal(Number(now) * 2, Number(price), '반값'); assert.ok(kind === 'ride' ? isVehicle(id) : decoItem(id), id); }
});
