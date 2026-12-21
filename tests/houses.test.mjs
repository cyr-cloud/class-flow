import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {HOUSES, HOUSE_RENT, YARD, houseAt, houseLook} from '../lib/space/houses.ts';
import {MEDIEVAL} from '../lib/space/medieval.ts';
import {FANTASY} from '../lib/space/fantasy.ts';

const maps = {medieval: MEDIEVAL, fantasy: FANTASY};
const file = (src) => new URL(`../public${src}`, import.meta.url);

test('분양 집은 일곱 채이고 지도의 오두막 · 풍차 자리와 같다 (GAME-211)', () => {
  assert.equal(HOUSES.length, 7);
  assert.deepEqual(HOUSE_RENT, {medieval: 1500, fantasy: 1800});
  for (const h of HOUSES) {
    assert.ok(maps[h.zone].props.some((p) => p.kind === h.kind && p.x === h.x && p.y === h.y), h.id);
    assert.equal(houseAt(h.zone, h.kind, h.x, h.y), h);
  }
  // 지도에 남은 오두막 · 풍차는 모두 분양 집이다
  for (const [zone, map] of Object.entries(maps)) for (const p of map.props) if (['cottage', 'windmill', 'fcottage'].includes(p.kind)) assert.ok(houseAt(zone, p.kind, p.x, p.y), `${zone} ${p.kind} ${p.x},${p.y}`);
});

test('빈 집은 1등급 그림과 팻말, 입주한 집은 등급 그림 · 3등급부터 마당', () => {
  for (const h of HOUSES) {
    const empty = houseLook(h, null);
    assert.equal(empty.grade, 1); assert.ok(empty.sign); assert.equal(empty.yard, null); assert.deepEqual(empty.pets, []);
    assert.ok(existsSync(file(empty.sign.src)), empty.sign.src);
    let last = 0;
    for (const grade of [1, 2, 3, 4, 5]) {
      const look = houseLook(h, {grade, owner: '유코', yard: [{src: '/a.webp', w: 360}, {src: '/b.webp', w: 420}]});
      assert.ok(existsSync(file(look.house.src)), look.house.src);
      assert.equal(look.sign, null);
      assert.equal(!!look.yard, grade >= YARD.from, `${h.id} ${grade} 마당`);
      assert.equal(look.pets.length, grade >= YARD.from ? 2 : 0);
      if (look.yard) assert.ok(existsSync(file(look.yard.src)), look.yard.src);
      // 집 그림은 자리 가운데 · 바닥선에 서고, 등급이 오를수록 넓어진다
      assert.equal(look.house.left + look.house.w / 2, h.x); assert.equal(look.house.top + look.house.h, h.y);
      assert.ok(look.house.w > last, `${h.id} ${grade} 폭`); last = look.house.w;
    }
    const pets = houseLook(h, {grade: 5, owner: '유코', yard: [null, {src: '/b.webp', w: 420}]}).pets;
    assert.equal(pets.length, 1); assert.ok(pets[0].left > h.x, '오른쪽 칸');
  }
});

test('집 문 앞과 마당은 걸어 다닐 수 있다', () => {
  for (const h of HOUSES) for (const dx of [-200, 0, 200]) assert.ok(maps[h.zone].walkable({x: h.x + dx, y: h.y + 60}), `${h.id} ${dx}`);
});

test('월세 · 올리는 값 · 집 번호가 DB 함수(docs/sql/20261217_house_rent.sql)와 같다', async () => {
  const {readFileSync} = await import('node:fs');
  const {HOUSE_UPGRADE, upgradeCost, parseBoard, leftText} = await import('../lib/space/houses.ts');
  const sql = readFileSync(new URL('../docs/sql/20261217_house_rent.sql', import.meta.url), 'utf8');
  const ids = sql.match(/check \(house in \(([^)]+)\)\)/)[1].replace(/'/g, '').split(', ');
  assert.deepEqual([...ids].sort(), HOUSES.map((h) => h.id).sort());
  // 이미 적용한 DB에 더하는 파일도 같은 집 번호 · 같은 함수 본문이어야 한다
  const more = readFileSync(new URL('../docs/sql/20261217_house_rent_more.sql', import.meta.url), 'utf8').replace(/\r\n/g, '\n'), base = sql.replace(/\r\n/g, '\n');
  assert.deepEqual(more.match(/check \(house in \(([^)]+)\)\)/)[1], sql.match(/check \(house in \(([^)]+)\)\)/)[1]);
  for (const name of ['house_rent_of', 'house_act']) { const cut = (t) => { const i = t.indexOf(`create or replace function public.${name}(`); return t.slice(i, t.indexOf('\n$$;', t.indexOf('$$', i) + 2)); }; assert.equal(cut(more), cut(base), name); }
  const rent = sql.match(/when p_house like 'f%' then (\d+) else (\d+) end;/);
  assert.deepEqual([Number(rent[2]), Number(rent[1])], [HOUSE_RENT.medieval, HOUSE_RENT.fantasy]);
  const up = sql.match(/then \(array\[([\d, ]+)\]\)\[p_grade\] else \(array\[([\d, ]+)\]\)\[p_grade\]/);
  assert.deepEqual(up[2].split(', ').map(Number), HOUSE_UPGRADE.medieval);
  assert.deepEqual(up[1].split(', ').map(Number), HOUSE_UPGRADE.fantasy);
  // 판타지 집은 f로 시작해야 DB가 판타지 값으로 받는다
  for (const h of HOUSES) assert.equal(h.id.startsWith('f'), h.zone === 'fantasy', h.id);
  assert.equal(upgradeCost(HOUSES[0], 1), 1500); assert.equal(upgradeCost(HOUSES[3], 4), 12000); assert.equal(upgradeCost(HOUSES[0], 5), null);
  // 서버 응답 읽기: 모르는 집 · 잘못된 등급은 버린다
  const b = parseBoard({now: '2026-12-17T00:00:00Z', balance: '900', houses: [{id: 'm1', owner: '유코', mine: true, grade: 3, paidUntil: '2026-12-20T00:00:00Z', weeks: 2}, {id: 'zz', grade: 1, paidUntil: 'x'}, {id: 'f1', grade: 9, paidUntil: 'x'}], lost: [{id: 1, house: 'f2', grade: 2, why: 'unpaid', at: 'x'}]});
  assert.equal(b.balance, 900); assert.deepEqual(b.houses.map((h) => h.id), ['m1']); assert.equal(b.lost.length, 1);
  assert.equal(parseBoard({houses: []}), null);
  assert.equal(leftText(3 * 86400000 + 4 * 3600000), '3일 4시간'); assert.equal(leftText(5400000), '1시간 30분'); assert.equal(leftText(0), '곧 마감');
});

test('밑동은 등급이 오를수록 넓어지고, 5등급이어도 문 앞 · 마당 두 칸에 설 수 있다', async () => {
  const {houseBlock, YARD_PET} = await import('../lib/space/houses.ts');
  for (const h of HOUSES) {
    const map = maps[h.zone];
    let last = 0;
    for (const g of [1, 2, 3, 4, 5]) { const b = houseBlock(h, g); assert.ok(b.right - b.left > last, `${h.id} ${g}`); last = b.right - b.left; assert.equal((b.left + b.right) / 2, h.x); assert.equal(b.bottom, h.y); }
    map.setExtraBlocks([houseBlock(h, 5)]);
    assert.equal(map.walkable({x: h.x + 200, y: h.y - 20}), false, `${h.id} 5등급 날개 뒤`);
    assert.ok(map.walkable({x: h.x, y: h.y + 30}), `${h.id} 문 앞`);
    for (const dx of YARD_PET.dx) assert.ok(map.walkable({x: h.x + dx, y: h.y + YARD_PET.dy}), `${h.id} 마당 ${dx}`);
    map.setExtraBlocks([]);
    assert.ok(map.walkable({x: h.x + 200, y: h.y - 20}), `${h.id} 1등급 옆`);
  }
});

test('집 상태 읽기: 마당 표시 값 · 내가 가진 드래곤 · 신수, SQL에 마당 · 칭호 함수', async () => {
  const {readFileSync} = await import('node:fs');
  const {parseBoard, isHouseDo} = await import('../lib/space/houses.ts');
  const {parsePetTag} = await import('../lib/space/pets.ts');
  const b = parseBoard({now: '2026-12-17T00:00:00Z', balance: 0, houses: [{id: 'm1', owner: '유코', mine: true, grade: 3, paidUntil: '2026-12-20T00:00:00Z', weeks: 2, yard: ['mars3', '<b>'], picked: true}, {id: 'f1', owner: '가', mine: false, grade: 1, paidUntil: '2026-12-20T00:00:00Z', weeks: 1}], lost: [], pets: [{id: 'mars', tag: 'mars3'}, {id: 'hyeonmu', tag: 'hyeonmu2'}, {id: 'x!', tag: 'x'}]});
  assert.deepEqual(b.houses[0].yard, ['mars3', null]); assert.equal(b.houses[0].picked, true);
  assert.deepEqual(b.houses[1].yard, [null, null]);
  assert.deepEqual(b.pets.map((p) => p.id), ['mars', 'hyeonmu']);
  assert.deepEqual(parsePetTag('mars3'), {id: 'mars', stage: 3}); assert.equal(parsePetTag('hyeonmu2').awake, 2);
  assert.ok(isHouseDo('yard'));
  const sql = readFileSync(new URL('../docs/sql/20261217_house_rent.sql', import.meta.url), 'utf8');
  for (const k of ['house', 'houses', 'rent', 'lord', 'keeper']) assert.ok(sql.includes(`'${k}', `), k);
  assert.ok(sql.includes("if l.grade < 3 then raise exception '마당은 3등급부터 생겨요.'"));
  // 신수 이름은 guardians.ts와 같다
  const {GUARDIAN_IDS} = await import('../lib/space/guardians.ts');
  for (const g of GUARDIAN_IDS) assert.ok(sql.includes(`'${g}'`), g);
});

test('인사말은 집주인이 직접 쓴다: 길이가 DB 제약과 같고, 줄바꿈 · 긴 글 · 글이 아닌 값은 다듬어 읽는다', async () => {
  const {readFileSync} = await import('node:fs');
  const {HOUSE_GREET_MAX, greetText, parseBoard, isHouseDo} = await import('../lib/space/houses.ts');
  const sql = readFileSync(new URL('../docs/sql/20261217_house_rent.sql', import.meta.url), 'utf8');
  assert.equal(Number(sql.match(/check \(length\(greet\) <= (\d+)\)/)[1]), HOUSE_GREET_MAX);
  assert.ok(sql.includes(`if length(t) > ${HOUSE_GREET_MAX} then`));
  assert.ok(sql.includes('greet_reports + 1 >= 3'), '신고 3건이면 가린다');
  assert.equal(greetText('  어서\n오세요  '), '어서 오세요'); assert.equal(greetText(3), ''); assert.equal(greetText('가'.repeat(99)).length, HOUSE_GREET_MAX);
  const b = parseBoard({now: 'x', balance: 0, admin: 1, houses: [{id: 'm1', grade: 1, paidUntil: 'x', greet: '안녕하세요', reported: true}, {id: 'm2', grade: 1, paidUntil: 'x', greet: 42, greetHidden: true, reports: 3}], lost: []});
  assert.deepEqual(b.houses.map((h) => [h.greet, h.greetHidden, h.reported, h.reports]), [['안녕하세요', false, true, 0], ['', true, false, 3]]);
  assert.equal(b.admin, true);
  for (const d of ['greet', 'report', 'ungreet']) assert.ok(isHouseDo(d), d);
});

test('「내 집으로 가기」 자리는 마을 서버와 같고, 집이 5등급으로 커져도 걸을 수 있는 문 앞이다', async () => {
  const {readFileSync} = await import('node:fs');
  const {HOUSES, HOUSE_GO_FROM, houseBlock, houseDoor} = await import('../lib/space/houses.ts');
  const {MEDIEVAL} = await import('../lib/space/medieval.ts');
  const {FANTASY} = await import('../lib/space/fantasy.ts');
  const maps = {medieval: MEDIEVAL, fantasy: FANTASY};
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  assert.equal(HOUSE_GO_FROM, 2);
  for (const zone of ['medieval', 'fantasy']) maps[zone].setExtraBlocks(HOUSES.filter((h) => h.zone === zone).map((h) => houseBlock(h, 5)));
  try {
    for (const h of HOUSES) {
      const s = houseDoor(h);
      assert.ok(server.includes(`${h.id}: { place: '${s.place}', x: ${s.x}, y: ${s.y} }`), `서버 자리 ${h.id}`);
      for (const [dx, dy] of [[0, 0], [-20, -10], [20, 10], [-20, 10], [20, -10]]) assert.ok(maps[s.place].walkable({x: s.x + dx, y: s.y + dy}), `${h.id} ${dx},${dy}`);
    }
  } finally { for (const zone of ['medieval', 'fantasy']) maps[zone].setExtraBlocks([]); }
});

test('LEGAL-33: 인사말은 욕설을 거르고, 탈퇴하면 집 기록이 지워지며, 돌려받지 못한다는 안내가 화면 · 약관에 있다', async () => {
  const {readFileSync} = await import('node:fs');
  const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const {hasBadWord} = await import('../chat-server/badwords.mjs');
  assert.ok(hasBadWord('시.발 어서 오세요')); assert.ok(!hasBadWord('어서 오세요, 반가워요!'));
  assert.ok(read('../app/api/space/[action]/route.ts').includes("body.do === 'greet' && typeof body.text === 'string' && hasBadWord(body.text)"));
  const sql = read('../docs/sql/20261217_house_rent.sql');
  assert.equal((sql.match(/references auth\.users\(id\) on delete cascade/g) ?? []).length, 3, '집 표 세 개 모두 계정과 함께 지워진다');
  const account = read('../docs/sql/20261217_house_rent_account.sql');
  for (const t of ['user_furniture where user_id = uid', 'house_leases where owner = uid', 'house_evictions where owner = uid', 'house_greet_reports where reporter_id = uid']) assert.ok(account.includes(`delete from public.${t};`), t);
  const dialog = read('../components/space/HouseDialog.tsx');
  assert.ok(dialog.includes('돌려받지 못해요') && dialog.includes('개인정보'));
  assert.ok(read('../app/(legal)/terms/page.tsx').includes('돌려주지 않아요') && read('../app/(legal)/privacy/page.tsx').includes('마을 집'));
});

test('E 키로 집 창 열기: 문 앞에서만 잡히고, 안내 글이 빈 집 · 내 집 · 남의 집을 가른다', async () => {
  const { HOUSES, nearHouseOf, houseHint, houseDoor } = await import('../lib/space/houses.ts');
  for (const h of HOUSES) {
    const d = houseDoor(h);
    assert.equal(nearHouseOf(h.zone, d)?.id, h.id);
    assert.equal(nearHouseOf(h.zone, { x: d.x, y: d.y + 400 }), null);
    assert.equal(nearHouseOf(h.zone === 'medieval' ? 'fantasy' : 'medieval', d)?.id === h.id, false);
  }
  const m1 = HOUSES[0];
  assert.match(houseHint(m1, { houses: [] }), /입주하기/);
  assert.match(houseHint(m1, { houses: [{ id: 'm1', owner: '유코', mine: true }] }), /내 집/);
  assert.match(houseHint(m1, { houses: [{ id: 'm1', owner: '고구마', mine: false }] }), /고구마의 집/);
  assert.match(houseHint(m1, { houses: [{ id: 'm1', owner: '유코', mine: true }] }), /들어가기/);
});

test('집 안(GAME-212): 등급이 오르면 방이 넓어지고, 현관 자리는 그대로이고, 서버 넓이 안에 든다', async () => {
  const { ROOM_SIZES, ROOM_WORLD, ROOM_WALL, ROOM_DOOR, ROOM_START, roomFloor, roomArea, roomMap, roomHouse, roomPlace, nearRoomDoor, roomArt } = await import('../lib/space/houseRoom.ts');
  const { HOUSE_ROOM, houseOf, parentOf } = await import('../chat-server/space.mjs');
  const { existsSync } = await import('node:fs');
  let before = 0;
  for (const g of [1, 2, 3, 4, 5]) {
    const s = ROOM_SIZES[g], f = roomFloor(g), a = roomArea(g);
    assert.ok(s.w * s.h > before, `${g}등급 방이 더 넓다`); before = s.w * s.h;
    assert.equal((f.left + f.right) / 2, ROOM_DOOR.x); assert.equal(f.bottom, roomFloor(1).bottom); // 현관 기준으로 넓어진다
    assert.ok(f.left >= 0 && f.right <= ROOM_WORLD.width && f.top - ROOM_WALL >= 0 && f.bottom <= ROOM_WORLD.height, `${g}등급 방이 판 안에 든다`);
    assert.ok(a.left >= HOUSE_ROOM.area.left && a.right <= HOUSE_ROOM.area.right && a.top >= HOUSE_ROOM.area.top && a.bottom <= HOUSE_ROOM.area.bottom);
    const m = roomMap(g);
    assert.ok(m.walkable(ROOM_START) && m.walkable(ROOM_DOOR)); assert.ok(!m.walkable({ x: f.left - 5, y: ROOM_START.y }) && !m.walkable({ x: ROOM_DOOR.x, y: f.top - 30 }));
  }
  assert.deepEqual(HOUSE_ROOM.start, ROOM_START);
  assert.ok(nearRoomDoor(ROOM_DOOR) && !nearRoomDoor(ROOM_START)); // 들어오자마자 도로 나가지 않는다
  for (const h of HOUSES) {
    assert.equal(roomHouse(roomPlace(h)), h); assert.equal(houseOf(roomPlace(h)), h.id); assert.equal(parentOf(roomPlace(h)), h.zone);
    for (const src of Object.values(roomArt(h.style))) assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
  }
  // 마당의 작은 친구(아기)는 실제 크기와 상관없이 잘 보이는 폭으로 그린다
  const { houseLook, YARD_PET } = await import('../lib/space/houses.ts');
  const tiny = houseLook(HOUSES[0], { grade: 3, owner: '유코', yard: [{ src: '/a.webp', w: 70 }, { src: '/b.webp', w: 340 }] });
  assert.equal(tiny.pets[0].w, YARD_PET.min); assert.equal(tiny.pets[1].w, Math.round(340 * YARD_PET.scale));
  assert.equal(roomHouse('house:x9'), null); assert.equal(roomHouse('medieval'), null); assert.equal(houseOf('house:x9'), null);
});

test("가구 목록(GAME-212): 110개, 번호 · 이름이 겹치지 않고 가장 작은 방에도 들어간다", async () => {
  const { FURNITURE, FURNITURE_CATS, furnitureOf } = await import("../lib/space/furniture.ts");
  const { ROOM_SIZES, ROOM_WALL } = await import("../lib/space/houseRoom.ts");
  assert.equal(FURNITURE.length, 560); // 110 + 세트 9 × 50(프린세스 2026-12-21)
  assert.equal(new Set(FURNITURE.map((f) => f.id)).size, FURNITURE.length);
  assert.equal(new Set(FURNITURE.map((f) => f.name)).size, FURNITURE.length);
  for (const f of FURNITURE) {
    assert.ok(FURNITURE_CATS[f.cat], f.id);
    assert.ok(f.price >= 100 && f.price <= 3000 && f.price % 10 === 0, `${f.id} 값`);
    if (f.place === "wall") assert.ok(f.w <= ROOM_SIZES[1].w / 2 && f.h <= ROOM_WALL - 40, `${f.id} 벽 크기`);
    // 러그는 1.6배로 키워(2026-12-19) 방 폭의 65%까지
    else if (f.place === "rug" && f.cat === "rug") assert.ok(f.w <= ROOM_SIZES[1].w * 0.65 && f.h <= ROOM_SIZES[1].h / 2, `${f.id} 러그 크기`);
    else assert.ok(f.w <= ROOM_SIZES[1].w / 2 && f.h <= ROOM_SIZES[1].h / 2, `${f.id} 바닥 크기`);
    assert.equal(furnitureOf(f.id), f);
  }
});

test('집 꾸미기(GAME-212 2단계): DB 값표 · 방 넓이 · 놓는 수가 화면 목록과 같고, 그림이 모두 있다', async () => {
  const { FURNITURE, FURNITURE_MAX, FURNITURE_QTY_MAX, ROOM_FLOORS, ROOM_WALLS, PET_SPOTS, skinItem, furnitureSrc, skinSrc, furnitureOf } = await import('../lib/space/furniture.ts');
  const { ROOM_SIZES, ROOM_WALL } = await import('../lib/space/houseRoom.ts');
  const sql = readFileSync(new URL('../docs/sql/20261218_house_furniture.sql', import.meta.url), 'utf8');
  // 세트 가구 · 바닥 · 벽지는 20261220_house_sets.sql이 더한다
  const sets = readFileSync(new URL('../docs/sql/20261220_house_sets.sql', import.meta.url), 'utf8')
    // 세트 화장실 · 주방 · 친구 자리(2026-12-21)
    + readFileSync(new URL('../docs/sql/20261221_house_sets_bath.sql', import.meta.url), 'utf8')
    // 프린세스 세트 · 15번 바닥 · 벽지(2026-12-21)
    + readFileSync(new URL('../docs/sql/20261221_house_princess.sql', import.meta.url), 'utf8');
  const seed = new Map([...(sql + sets).matchAll(/\('([a-z0-9-]+)', (\d+), '(floor|rug|wall|roomfloor|roomwall)'\)/g)].map((m) => [m[1], [Number(m[2]), m[3]]]));
  const want = new Map([...FURNITURE.map((f) => [f.id, [f.price, f.place]]),
    ...ROOM_FLOORS.filter((s) => s.price > 0).map((s) => [skinItem('floor', s.id), [s.price, 'roomfloor']]), ...ROOM_WALLS.filter((s) => s.price > 0).map((s) => [skinItem('wall', s.id), [s.price, 'roomwall']])]);
  assert.deepEqual(Object.fromEntries(seed), Object.fromEntries(want));
  // 방 넓이 · 등급별 놓는 수 · 같은 가구 수는 DB 함수에 숫자로 들어 있다
  assert.ok(sql.includes(`array[${[1, 2, 3, 4, 5].map((g) => ROOM_SIZES[g].w).join(', ')}]`) && sql.includes(`array[${[1, 2, 3, 4, 5].map((g) => ROOM_SIZES[g].h).join(', ')}]`));
  assert.ok(sql.includes(`array[${[1, 2, 3, 4, 5].map((g) => FURNITURE_MAX[g]).join(', ')}]`) && sql.includes(`>= ${FURNITURE_QTY_MAX} then`) && sql.includes(`- ${ROOM_WALL} or`));
  // 바닥 · 벽지는 0(옛 무늬) · 1(기본)이 값 없이 있고 2~14를 판다(7~14는 세트와 짝, 2026-12-19). DB도 14까지 받는다
  for (const list of [ROOM_FLOORS, ROOM_WALLS]) assert.deepEqual(list.map((s) => s.id).sort((a, b) => a - b), Array.from({ length: 16 }, (_, i) => i));
  // 화면도 마지막 번호까지 그대로 읽는다(2026-12-21 15번이 기본으로 보였던 일)
  const { readRoomDecor } = await import('../lib/space/roomDecor.ts');
  assert.equal(readRoomDecor({ house: 'f3', grade: 3, floor: 15, wall: 15, items: [] })?.floor, 15);
  assert.equal(readRoomDecor({ house: 'f3', grade: 3, floor: 15, wall: 15, items: [] })?.wall, 15);
  assert.ok(sets.includes('between 0 and 15') && sets.includes("'^r[fw]([0-9]|1[0-5])$'"));
  assert.ok([...ROOM_FLOORS, ...ROOM_WALLS].every((s) => (s.id <= 1) === (s.price === 0)));
  const has = (src) => existsSync(new URL(`../public${src}`, import.meta.url));
  assert.deepEqual(FURNITURE.filter((f) => !has(furnitureSrc(f.id))).map((f) => f.id), []);
  for (const k of ['floor', 'wall']) for (let i = 1; i <= 15; i++) assert.ok(has(skinSrc(k, i)), `${k}-${i}`);
  // 발자국 기록 이름(60자까지)에 house_charge가 39자(:n:uuid)를 붙인다: 가장 긴 가구 · 바닥 이름도 들어가야 산다
  assert.ok(sql.includes("'fur:' || p_item") && Math.max(...[...want.keys()].map((k) => ('fur:' + k).length)) + 39 <= 60);
  // 친구 자리는 목록에 있는 바닥 · 깔개 가구이고 DB가 아는 이름과 같다
  // 세트 방석 · 둥지는 DB가 이름 규칙(^s?-(petbed|nest)$)으로 받는다(2026-12-21)
  for (const id of Object.keys(PET_SPOTS)) assert.ok(furnitureOf(id) && (sql.includes(`'${id}'`) || (/^s[wpcfmskjr]-(petbed|nest)$/.test(id) && sets.includes("k !~ '^s[wpcfmskjr]-(petbed|nest)$'"))), id);
});

test('집 꾸미기: 가구는 어느 등급에서도 방 안에만 놓이고 현관 앞을 막지 않는다', async () => {
  const { FURNITURE, furnitureOf } = await import('../lib/space/furniture.ts');
  const { ROOM_DOOR, ROOM_START, ROOM_WALL, roomFloor, roomMap } = await import('../lib/space/houseRoom.ts');
  const { clampPlace, furnitureBlock, furnitureZ, readRoomDecor, readFurnitureState } = await import('../lib/space/roomDecor.ts');
  for (const g of [1, 2, 3, 4, 5]) {
    const r = roomFloor(g);
    for (const f of FURNITURE) for (const [x, y] of [[-999, -999], [9999, 9999], [ROOM_DOOR.x, ROOM_DOOR.y], [ROOM_START.x, ROOM_START.y], [r.left, r.top], [r.right, r.bottom]]) {
      const p = clampPlace(f, g, x, y);
      assert.ok(p.x - f.w / 2 >= r.left - 0.5 && p.x + f.w / 2 <= r.right + 0.5, `${f.id} ${g} 좌우`);
      // DB가 받는 범위와 같다: 벽 장식은 뒷벽 안, 나머지는 바닥 안
      if (f.place === 'wall') assert.ok(p.y - f.h >= r.top - ROOM_WALL && p.y <= r.top + 10, `${f.id} ${g} 벽`);
      else assert.ok(p.y >= r.top && p.y <= r.bottom, `${f.id} ${g} 바닥`);
      // 어디에 놓아도 들어와 서는 자리와 현관 깔개는 걸을 수 있다
      const b = furnitureBlock({ item: f.id, ...p });
      assert.equal(!!b, f.place === 'floor');
      if (b) {
        const m = roomMap(g);
        m.setExtraBlocks([b]);
        assert.ok(m.walkable(ROOM_START) && m.walkable(ROOM_DOOR), `${f.id} ${g} 현관`);
        m.setExtraBlocks([]);
      }
    }
  }
  assert.ok(furnitureZ(furnitureOf('rug-round'), 1500) < furnitureZ(furnitureOf('frame-large'), 1000) && furnitureZ(furnitureOf('bed-single'), 1500) === 1500);
  // 서버 응답: 모르는 가구는 버리고, 이상한 값은 기본으로
  const d = readRoomDecor({ house: 'm1', mine: true, grade: 3, floor: 16, wall: 0, items: [{ id: 1, item: 'bed-single', x: 1200, y: 1400, pet: null }, { id: 2, item: '없는것', x: 1, y: 1 }, { id: 3, item: 'pet-bed', x: 1, y: 2, pet: 'mars3', petId: 'mars' }] });
  assert.deepEqual([d.floor, d.wall, d.items.map((i) => i.id), d.items[1].pet], [1, 0, [1, 3], 'mars3']);
  assert.equal(readRoomDecor({ house: '없는집', grade: 1 }), null);
  assert.deepEqual(readFurnitureState({ balance: 10, owned: { 'bed-single': 2, x: 0 }, used: null, pets: [{ id: 'mars', tag: 'mars3' }, {}] }), { balance: 10, owned: { 'bed-single': 2 }, used: {}, pets: [{ id: 'mars', tag: 'mars3' }] });
});

test('문 앞 칸(2026-12-18 「그 앞으로 가면 알아서 들어가지게, 대신 좁게」): 문 자리는 칸 안, 집에서 나와 서는 자리는 칸 밖', async () => {
  const { HOUSES, atDoor, doorSpot, houseDoor, houseBlock } = await import('../lib/space/houses.ts');
  for (const h of HOUSES) for (let g = 1; g <= 5; g++) {
    const s = doorSpot(h, g);
    assert.ok(atDoor(h, g, s), `${h.id} ${g}등급 문 자리`);
    const b = houseBlock(h, g);
    assert.ok(s.x > b.left && s.x < b.right && s.y > b.bottom, `${h.id} ${g}등급 문 자리가 집 밑동 아래`);
    // 마을 서버는 문 앞(houseDoor) +30, 가로 ±20 · 세로 ±10에 내려 준다
    const d = houseDoor(h);
    for (const dx of [-20, 0, 20]) for (const dy of [20, 30, 40]) assert.ok(!atDoor(h, g, { x: d.x + dx, y: d.y + dy }), `${h.id} ${g}등급 나온 자리 ${dx},${dy}`);
    // 서버는 문 앞 260 안에서만 들여보낸다
    assert.ok(Math.hypot(s.x - d.x, s.y - d.y) < 200);
    // 그 등급 집 밑동이 있어도 문 자리까지 걸어갈 수 있다
    maps[h.zone].setExtraBlocks([houseBlock(h, g)]);
    try { assert.ok(maps[h.zone].walkable(s), `${h.id} ${g}등급 문 자리 걸을 수 있음`); } finally { maps[h.zone].setExtraBlocks([]); }
  }
});

test('상판 위 물건(2026-12-18 「책상위에 컴터가 올라가게」) · 벽에 붙이기(「벽쪽에도 올라갈수있게」)', async () => {
  const { FURNITURE, TABLETOP, TABLE_TOPS, furnitureOf } = await import('../lib/space/furniture.ts');
  const { roomFloor } = await import('../lib/space/houseRoom.ts');
  const { TABLETOP_RISE, clampPlace, furnitureBlock, furnitureZ, restingOn, tableTop } = await import('../lib/space/roomDecor.ts');
  const ids = new Set(FURNITURE.map((f) => f.id));
  for (const id of [...TABLETOP, ...Object.keys(TABLE_TOPS)]) assert.ok(ids.has(id), id);
  for (const id of TABLETOP) assert.equal(furnitureOf(id).place, 'floor', id);
  // DB가 같은 목록으로 상판 높이를 허락한다
  // furniture_act의 마지막 판(프린세스 세트까지, 2026-12-21)
  const sql = readFileSync(new URL('../docs/sql/20261221_house_princess.sql', import.meta.url), 'utf8');
  const list = sql.match(/array\[('[^\]]+)\]\) then 240/)[1].split(',').map((s) => s.trim().replace(/'/g, ''));
  assert.deepEqual(new Set(list), TABLETOP);
  assert.equal(TABLETOP_RISE, 240);
  for (const g of [1, 3, 5]) {
    const r = roomFloor(g);
    for (const tid of Object.keys(TABLE_TOPS)) {
      const tf = furnitureOf(tid);
      // 상판 가구를 벽에 바짝 붙인다: 바닥 위쪽 끝 6 아래까지
      const desk = { id: 1, item: tid, ...clampPlace(tf, g, 1200, -9999), pet: null, petId: null };
      assert.equal(desk.y, r.top + 6, `${tid} 벽에 붙음`);
      const top = tableTop(desk);
      assert.ok(top.top >= r.top - TABLETOP_RISE, `${tid} 상판 높이`);
      const items = [desk];
      const mf = furnitureOf('monitor-dual');
      const p = clampPlace(mf, g, desk.x, Math.round((top.top + top.bottom) / 2) + 10, items);
      assert.ok(p.y >= top.top && p.y <= top.bottom, `${tid} 상판 띠 안`);
      const mon = { id: 2, item: 'monitor-dual', ...p, pet: null, petId: null };
      assert.equal(restingOn(mon, items)?.id, 1);
      assert.ok(furnitureZ(mf, mon.y, restingOn(mon, items)) > furnitureZ(tf, desk.y), `${tid} 모니터가 앞에`);
      assert.equal(furnitureBlock(mon, [...items, mon]), null);
      // 바닥 가구(침대)는 상판에 올라가지 않는다
      const bed = clampPlace(furnitureOf('bed-single'), g, desk.x, mon.y, items);
      assert.ok(bed.y >= r.top + 6);
    }
  }
});

test('집 안 소파 · 의자에 앉고 침대에 눕는다 (GAME-212 「침대랑 소파에 앉기·눕기」)', async () => {
  const { FURNITURE, SIT_SPOTS, LIE_SPOTS, LIE_CHIN } = await import('../lib/space/furniture.ts');
  const { roomMap } = await import('../lib/space/houseRoom.ts');
  const { furnitureSeats } = await import('../lib/space/roomDecor.ts');
  const ids = new Set(FURNITURE.map((f) => f.id));
  // 자리가 있는 가구는 모두 목록에 있는 바닥 가구이고, 한 가구 안 자리끼리는 마을 서버가 같은 자리로 보는 30보다 멀다
  for (const [id, spots] of [...Object.entries(SIT_SPOTS), ...Object.entries(LIE_SPOTS)]) {
    assert.ok(ids.has(id), id);
    for (let a = 0; a < spots.length; a++) for (let b = a + 1; b < spots.length; b++) assert.ok(Math.abs(spots[a].x - spots[b].x) > 30, id);
  }
  for (const id of ['sofa-2', 'sofa-3', 'armchair', 'bed-single', 'bed-double', 'bed-canopy', 'bed-bunk', 'hammock']) assert.ok(SIT_SPOTS[id] || LIE_SPOTS[id], id);
  assert.equal(LIE_SPOTS['bed-bunk'].length, 2);
  for (const s of Object.values(LIE_SPOTS).flat()) assert.ok(s.cover[0] > 0 && s.cover[0] < s.cover[1] && s.cover[1] <= 1);

  const m = roomMap(3);
  const items = [{ item: 'sofa-2', x: 1000, y: 1200 }, { item: 'bed-single', x: 1400, y: 1300 }];
  m.setExtraSeats(furnitureSeats(items));
  try {
    // 소파 앞에 서면 가까운 쪽 자리에 앉고, 앉는 판 높이가 마을 의자처럼 잡힌다
    const seat = m.nearSeat({ x: 1030, y: 1240 });
    assert.deepEqual([seat.x, seat.y], [1040, 1202]);
    assert.equal(m.chairLift(seat), 35);
    assert.equal(m.lieAt(seat), null);
    // 침대 앞에 서면 눕는 자리: 의자 그림이 아니고(높이 없음) 얼굴은 베개 쪽, 턱이 이불 위 끝에 걸린다
    const bed = m.nearSeat({ x: 1400, y: 1350 });
    assert.deepEqual([bed.x, bed.y], [1400, 1302]);
    assert.equal(m.chairLift(bed), null);
    const face = m.lieAt(bed);
    assert.equal(face.x, 1400);
    assert.equal(face.y, 1300 - 187 + 187 * 0.36 - LIE_CHIN);
    assert.ok(face.y < bed.y - 100, '얼굴이 침대 위쪽 베개 자리');
  } finally { m.setExtraSeats([]); }
  assert.equal(m.nearSeat({ x: 1030, y: 1240 }), null, '방을 나가면 자리를 비운다');
});

test('빈 집은 모델하우스: 집 종류마다 1등급 방에 가구 10개를 규칙대로 놓는다(GAME-225)', async () => {
  const { modelDecor, MODEL_ROOMS } = await import('../lib/space/modelHouse.ts');
  const { clampPlace, furnitureBlock, restingOn } = await import('../lib/space/roomDecor.ts');
  const { furnitureOf, FURNITURE_MAX, TABLETOP } = await import('../lib/space/furniture.ts');
  const { HOUSES } = await import('../lib/space/houses.ts');
  for (const h of HOUSES) {
    const d = modelDecor(h.id);
    assert.ok(d && d.model && !d.mine && d.grade === 1, h.id);
    assert.ok(d.items.length <= 20 && FURNITURE_MAX[1] === 10, h.id); // 전시용이라 1등급 한도를 넘는다(2026-12-20 허락받음)
    assert.ok(d.items.every((p) => p.id < 0), '가구 번호는 음수');
  }
  for (const [style, m] of Object.entries(MODEL_ROOMS)) {
    const d = modelDecor(style);
    for (const p of d.items) {
      const f = furnitureOf(p.item);
      assert.ok(f, p.item);
      assert.deepEqual(clampPlace(f, 1, p.x, p.y, d.items, p.id), { x: p.x, y: p.y }, `${style} ${p.item}는 놓을 수 있는 자리`);
      if (TABLETOP.has(p.item) && ['candle', 'tea-set', 'f-spellbook'].includes(p.item)) assert.ok(restingOn(p, d.items), `${p.item}는 상판 위`);
    }
    const blocks = d.items.map((p) => furnitureBlock(p, d.items)).filter(Boolean);
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      assert.ok(!(a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom), `${style} 가구끼리 겹치지 않는다`);
    }
    assert.ok(m.floor >= 1 && m.wall >= 1);
  }
  assert.equal(modelDecor('nope'), null);
});

test('침대 머리맡 · 옆에 서서 앉기를 눌러도 바닥이 아니라 침대에 눕는다(2026-12-18)', async () => {
  const { furnitureSeats } = await import('../lib/space/roomDecor.ts');
  const { roomMap } = await import('../lib/space/houseRoom.ts');
  const m = roomMap(1);
  try {
    m.setExtraSeats(furnitureSeats([{ item: 'bed-single', x: 900, y: 1300 }, { item: 'bed-bunk', x: 1300, y: 1400 }, { item: 'bed-double', x: 1500, y: 1700 }]));
    // 나무 침대 머리판 바로 위(자리에서 180 떨어짐)
    const head = m.nearSeat({ x: 900, y: 1120 });
    assert.deepEqual([head.x, head.y], [900, 1302]);
    assert.ok(m.lieAt(head));
    // 이층 침대: 위쪽에 서면 위 칸, 아래쪽이면 아래 칸
    assert.equal(m.nearSeat({ x: 1300, y: 1130 }).x, 1320);
    assert.equal(m.nearSeat({ x: 1300, y: 1380 }).x, 1280);
    // 넓은 침대: 왼쪽 · 오른쪽
    assert.equal(m.nearSeat({ x: 1440, y: 1560 }).x, 1463);
    assert.equal(m.nearSeat({ x: 1560, y: 1560 }).x, 1537);
    // 침대에서 멀면 칸 밖: 원래대로 110 안의 자리만
    assert.equal(m.nearSeat({ x: 600, y: 1000 }), null);
  } finally { m.setExtraSeats([]); }
});
