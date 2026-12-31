import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import * as world from '../lib/space/world.ts';
import {NEAR, SPOT, videoId} from '../lib/space/screen.ts';
import * as screen from '../chat-server/screen.mjs';
import {GUIDE, NPCS, STEPS, isStep, nearNpc, nextStep} from '../lib/space/npcs.ts';

const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
const same = (name) => { const m = server.match(new RegExp(`export const ${name} = (.+);`)); return m && Function(`return (${m[1]})`)(); };

/** 걸어서 닿는 바닥(20px 격자) */
const fill = (map, from) => {
  const g = 20, seen = new Set(), todo = [[Math.round(from.x / g) * g, Math.round(from.y / g) * g]];
  while (todo.length) {
    const [x, y] = todo.pop(), k = `${x},${y}`;
    if (seen.has(k) || !map.walkable({x, y})) continue;
    seen.add(k);
    todo.push([x + g, y], [x - g, y], [x, y + g], [x, y - g]);
  }
  return [...seen].map((k) => k.split(',').map(Number));
};

test('the map and the live server agree', () => {
  for (const name of ['AREA', 'START', 'SPEED', 'RUN', 'MAX_TEXT', 'QUIET']) assert.deepEqual(same(name), world[name], name);
  assert.equal(same('TOPICS'), world.TOPICS.length);
});

test('people start on open ground and every seat and quiet desk can be reached', () => {
  for (let x = -180; x <= 180; x += 30) for (let y = -90; y <= 90; y += 30) assert.ok(world.walkable({x: world.START.x + x, y: world.START.y + y}), `${x},${y}`);
  // 시작 자리에서 걸어서 갈 수 있는 곳을 모두 칠한다
  const g = 20, seen = new Set(), todo = [[world.START.x, world.START.y]];
  while (todo.length) {
    const [x, y] = todo.pop(), k = `${x},${y}`;
    if (seen.has(k) || !world.walkable({x, y})) continue;
    seen.add(k);
    todo.push([x + g, y], [x - g, y], [x, y + g], [x, y - g]);
  }
  const reach = [...seen].map((k) => k.split(',').map(Number));
  assert.ok(world.SEAT_SPOTS.length > 40);
  for (const s of world.SEAT_SPOTS) assert.ok(reach.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < 100), JSON.stringify(s));
  for (const name of world.PLACES.map((p) => p.name)) assert.ok(reach.some(([x, y]) => world.placeOf({x, y}) === name), name);
  assert.ok(world.SEAT_SPOTS.some(world.isQuiet));
});

test('walls stop walking, sliding along them works, and nobody leaves the map', () => {
  const f = world.PROPS.find((p) => p.kind === (world.CHRISTMAS ? 'xmastree' : 'fountain')).block;
  const below = {x: (f.left + f.right) / 2, y: f.bottom + 20};
  assert.deepEqual(world.stepTo(below, 0, -20), below);
  assert.notEqual(world.stepTo(below, 10, -20).x, below.x);
  let p = {x: world.START.x, y: world.START.y};
  for (let i = 0; i < 2000; i++) p = world.stepTo(p, 10, 7);
  assert.ok(p.x <= world.AREA.right && p.y <= world.AREA.bottom);
  assert.equal(world.nearSeat(world.SEAT_SPOTS[0], []).x, world.SEAT_SPOTS[0].x);
  assert.notDeepEqual(world.nearSeat(world.SEAT_SPOTS[0], [world.SEAT_SPOTS[0]]), world.SEAT_SPOTS[0]);
});

test('joining and pictures need the same site and an open game', () => {
  const api = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  const order = ["headers.get('origin')", 'await checkGame(', '!me.open', 'readLooks(keys', 'spaceTicket(secret'].map((s) => api.indexOf(s));
  assert.ok(order.every((n, i) => n > 0 && (i === 0 || n > order[i - 1])), order.join());
});

test('every dog stands on open ground with room to walk up and talk', () => {
  assert.equal(new Set(NPCS.map((n) => n.id)).size, 6);
  assert.ok(NPCS.some((n) => n.id === GUIDE));
  for (const n of NPCS) {
    assert.ok(world.walkable(n), n.name);
    assert.ok([-60, 0, 60].some((d) => world.walkable({x: n.x + d, y: n.y + 40})), n.name);
    assert.equal(nearNpc({x: n.x, y: n.y + 60}).id, n.id);
    for (const s of world.SEAT_SPOTS) assert.ok(Math.hypot(s.x - n.x, s.y - n.y) > 50, `${n.name} sits on a seat`);
    for (const m of NPCS) if (m !== n) assert.ok(Math.hypot(m.x - n.x, m.y - n.y) > 400);
  }
  assert.equal(nearNpc({x: 2100, y: 2000}), null);
});

test('the guide shows one step at a time and can be skipped', () => {
  assert.equal(nextStep([]), 'walk');
  assert.equal(nextStep(['walk', 'react']), 'talk');
  assert.equal(nextStep([...STEPS]), null);
  assert.equal(nextStep(['walk', 'skip']), null);
  for (const bad of ['', 'gold', null, {}, ['walk']]) assert.equal(isStep(bad), false);
  const api = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  assert.ok(api.indexOf("me.access !== 'admin'") < api.indexOf('finishStep(body.step)'));
  assert.ok(api.indexOf('isStep(body.step)') < api.indexOf('finishStep(body.step)'));
});

test('확대와 축소는 범위 안에서만, 위로 굴리면 커지고 원래 크기로 돌아오기 쉽다', async () => {
  const {ZOOM, clampZoom, wheelZoom} = await import('../lib/space/zoom.ts');
  assert.equal(clampZoom(9), ZOOM.max); assert.equal(clampZoom(0), ZOOM.min); assert.equal(clampZoom(NaN), 1); assert.equal(clampZoom(1.02), 1);
  assert.ok(wheelZoom(1, -100) > 1); assert.ok(wheelZoom(1, 100) < 1); assert.equal(wheelZoom(1, -9999), wheelZoom(1, -120)); assert.ok(wheelZoom(1, -3, 1) > 1);
  let z = 1; for (let i = 0; i < 50; i++) z = wheelZoom(z, 100); assert.equal(z, ZOOM.min); for (let i = 0; i < 80; i++) z = wheelZoom(z, -100); assert.equal(z, ZOOM.max);
});

test('의자 자리에서만 앉은 그림을 쓰고 앉는 높이만큼 올린다', async () => {
  const w = await import('../lib/space/world.ts');
  const at = (kind, x, y) => { const p = w.PROPS.find((q) => q.kind === kind); return {x: p.x + x, y: p.y + y}; };
  assert.equal(w.chairLift(at('bench', 34, 2)), 20); assert.equal(w.chairLift(at('desk2', 54, -32)), 25); assert.equal(w.chairLift(at('table2', -82, -6)), 22);
  assert.equal(w.chairLift(at('mat', 46, -18)), null); assert.equal(w.chairLift({x: 2059, y: 1578}), null);
});

test('screen: spot matches the server and only YouTube videos are read from a link', () => {
  assert.deepEqual([SPOT, NEAR], [screen.SPOT, screen.NEAR]);
  const id = 'v3J99bdwdgU';
  for (const ok of [`https://www.youtube.com/watch?v=${id}&t=10s`, `youtu.be/${id}?si=x`, `https://m.youtube.com/watch?v=${id}`, `https://youtube.com/shorts/${id}`, `https://music.youtube.com/watch?v=${id}`, ` https://www.youtube.com/live/${id} `]) assert.equal(videoId(ok), id, ok);
  for (const bad of ['', 'hello', `https://evil.com/watch?v=${id}`, `https://youtube.com.evil.com/watch?v=${id}`, `https://notyoutube.com/watch?v=${id}`, 'https://youtube.com/watch?v=short', 'https://youtube.com/@channel', 'javascript:alert(1)', `https://youtube.com/watch?v=${id}x`]) assert.equal(videoId(bad), null, bad);
});

test('오피스(GAME-73): 서버와 값이 같고, 입구에서 모든 자리·나가는 문에 걸어갈 수 있고, 마을 문도 닿는다', async () => {
  const o = await import('../lib/space/office.ts');
  assert.deepEqual(same('OFFICE_AREA'), o.OFFICE_AREA);
  assert.deepEqual(same('OFFICE_START'), o.OFFICE_START);
  assert.deepEqual(same('OFFICE_EXIT'), o.OFFICE_EXIT);
  assert.deepEqual(same('OFFICE_OUTSIDE'), o.OFFICE_OUTSIDE);
  assert.deepEqual(same('OFFICE_DOOR'), world.DOORS.office);
  assert.equal(same('DOOR_NEAR'), o.OFFICE_NEAR);
  const reach = fill(o.OFFICE, o.OFFICE_START);
  const near = (s, d = 100) => reach.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < d);
  assert.ok(o.OFFICE.walkable(o.OFFICE_START));
  assert.ok(o.OFFICE.seats.length >= 66, `${o.OFFICE.seats.length}`);
  for (const s of o.OFFICE.seats) assert.ok(near(s), JSON.stringify(s));
  assert.ok(near(o.OFFICE_EXIT, o.OFFICE_NEAR));
  // 회의실은 앞 유리벽 문으로만 들어간다
  const table = o.OFFICE.props.find((p) => p.kind === 'meettable');
  assert.ok(near({x: table.x, y: table.y - 40}));
  assert.equal(o.OFFICE.walkable({x: 4240, y: 1400}), false, 'glass wall');
  // 책상 자리는 의자 높이로 앉고, 아무 바닥은 아니다
  const d = o.OFFICE.props.find((p) => p.kind === 'odesk2');
  assert.equal(o.OFFICE.chairLift({x: d.x + 56, y: d.y - 36}), 25);
  assert.equal(o.OFFICE.chairLift(o.OFFICE_START), null);
  // 마을에서 오피스 문과 나와서 서는 곳에 걸어갈 수 있다
  const village = fill(world.VILLAGE, world.START);
  for (const s of [world.DOORS.office, o.OFFICE_OUTSIDE]) assert.ok(village.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < 60), JSON.stringify(s));
  assert.ok(Math.hypot(o.OFFICE_OUTSIDE.x - world.DOORS.office.x, o.OFFICE_OUTSIDE.y - world.DOORS.office.y) > world.DOOR_NEAR, 'not back on the door');
});

test('컬렉션 하나 = 공간 하나: 열린 컬렉션과 짝인 공간만 들어가고, 서버도 같은 짝을 안다', async () => {
  const m = await import('../lib/characters/model.ts');
  // 서버가 아는 공간은 모두 앱 짝 표에 같은 이름으로 있다
  // 판타지 모험대도 2026-12-14 학생 공개(「판타지존도 중세왕국 기본캐릭 다 열거나 판타지존 캐릭터 하나라도 얻은경우에만 가능」): 다른 존과 같은 짝
  for (const [space, name] of Object.entries(same('SPACE_COLLECTION'))) assert.equal(m.COLLECTIONS.find((c) => c.space === space)?.name, name, space);
  assert.ok(m.COLLECTIONS.some((c) => c.space === 'fantasy'), '판타지 모험대도 공간 짝이 있다');
  assert.ok(Object.hasOwn(same('SPACE_COLLECTION'), 'office'));
  // 공간 이름은 서로 다르고 서버가 받는 모양(영문 소문자)이다
  const spaces = m.COLLECTIONS.flatMap((c) => (c.space ? [c.space] : []));
  assert.equal(new Set(spaces).size, spaces.length);
  for (const s of spaces) assert.match(s, /^[a-z]{1,20}$/);
  const roster = [{id: 1, col: '오피스'}, {id: 20, col: '중세 왕국'}];
  assert.deepEqual(m.openSpaces(roster, []), ['office']);
  assert.deepEqual(m.openSpaces(roster, [20]), ['office', 'medieval']);
});

test('오피스 팀플 구역: 서버와 같고, 겹치지 않고, 팀마다 앉을 책상 자리가 있다', async () => {
  const o = await import('../lib/space/office.ts');
  assert.deepEqual(same('OFFICE_ZONES'), o.OFFICE_ZONES);
  for (const a of o.OFFICE_ZONES) for (const b of o.OFFICE_ZONES) if (a !== b) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${a.id}/${b.id}`);
  const seats = (z) => o.OFFICE.seats.filter((s) => o.zoneOf(s)?.id === z).length;
  // 2026-12-02 「6명 × 10팀 이상」(업스테이지 새싹 40명 기준): 팀 구역 10개 이상, 팀마다 6자리 이상
  const teams = o.OFFICE_ZONES.filter((z) => z.id.startsWith('team'));
  assert.ok(teams.length >= 10, `${teams.length}`);
  for (const z of teams) assert.ok(seats(z.id) >= 6, `${z.id} ${seats(z.id)}`);
  assert.equal(seats('meet'), 15, '회의실 15명');
  assert.equal(seats('lounge'), 8);
  // 사람이 앉은 책상 자리는 모두 어느 팀 안이다
  for (const s of o.OFFICE.seats) if (o.OFFICE.chairLift(s) === 25 && s.y > 1300) assert.ok(o.zoneOf(s), JSON.stringify(s));
  assert.equal(o.zoneOf(o.OFFICE_START), null, '들어오는 곳은 복도');
  // 팀 구역은 복도 가운데선까지 넓게: 겹치지 않고, 책상 옆 통로에 서도 그 팀
  for (const a of teams) for (const b of teams) if (a !== b) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${a.id}/${b.id} 겹치지 않음`);
  assert.equal(o.zoneOf({ x: 1000 - 560, y: 1450 })?.id, 'team1', '책상 왼쪽 끝 옆 통로도 1팀');
  assert.equal(o.zoneOf({ x: 1650, y: 1450 })?.id, 'team2', '복도 가운데선 넘으면 옆 팀');
  assert.equal(o.zoneOf(o.OFFICE_BOSS_SEAT), null, '대표 자리는 팀 구역 밖');
  // 대표 자리: 서버와 같고, 사장님 책상의 실제 앉는 자리이며, 의자 높이로 앉는다
  assert.deepEqual(same('OFFICE_BOSS_SEAT'), o.OFFICE_BOSS_SEAT);
  assert.ok(o.OFFICE.seats.some((s) => o.atBossSeat(s)) && o.OFFICE.chairLift(o.OFFICE_BOSS_SEAT) === 25);
});

test('오피스 직원 강아지: 여섯 마리, 이름이 겹치지 않고, 입구에서 걸어가 말을 걸 수 있다', async () => {
  const o = await import('../lib/space/office.ts');
  const n = await import('../lib/space/npcs.ts');
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  assert.equal(n.OFFICE_NPCS.length, 6);
  assert.equal(new Set(n.ALL_NPCS.map((x) => x.id)).size, 30, '마을 6 + 오피스 6 + 중세 고양이 6 + 판타지 숲 동물 6 + 골목 길고양이 6');
  assert.deepEqual(n.OFFICE_NPC_IDS, ['ceo', 'head', 'manager', 'assistant', 'senior', 'intern']);
  const reach = fill(o.OFFICE, o.OFFICE_START);
  for (const d of n.OFFICE_NPCS) {
    assert.ok(files.includes(`'npc-${d.id}'`), d.id);
    assert.ok(reach.some(([x, y]) => Math.hypot(x - d.x, y - d.y) < n.TALK_DISTANCE - 20), `${d.id} 옆에 설 수 있다`);
  }
  assert.equal(n.npcsOf('office'), n.OFFICE_NPCS);
  assert.equal(n.npcsOf('village'), n.NPCS);
  assert.equal(n.nearNpc({ x: 2875, y: 1330 }, undefined, n.OFFICE_NPCS)?.id, 'ceo');
  assert.equal(n.nearNpc({ x: 2875, y: 1330 }), null, '마을 목록에는 직원이 없다');
});

test('오피스 회의실: 옆벽은 못 지나가고 입구 틈으로만 들어간다, 유리판이 벽 자리를 덮는다', async () => {
  const o = await import('../lib/space/office.ts');
  for (const y of [1000, 1200, 1400, 1600]) assert.equal(o.OFFICE.walkable({ x: 4240, y }), false, `왼쪽 벽 ${y}`);
  for (const y of [1200, 1400]) assert.equal(o.OFFICE.walkable({ x: 5290, y }), false, `오른쪽 끝 ${y}`);
  for (const x of [4300, 4900, 5100]) assert.equal(o.OFFICE.walkable({ x, y: 1672 }), false, `앞벽 ${x}`);
  assert.equal(o.OFFICE.walkable({ x: 4590, y: 1672 }), true, '입구 틈');
  const door = o.OFFICE_MEET_DOOR;
  assert.ok(door.left < 4590 && door.right > 4590, '매트가 입구에');
  assert.ok(o.OFFICE_GLASS.some((g) => g.left <= 4240 && g.right >= 4240 && g.top <= 1000 && g.bottom >= 1600), '왼쪽 유리판');
});

test('오피스 출입 게이트: 가운데로 지나갈 수 있고, 앞뒤로 가까이 오면 열린다', async () => {
  const o = await import('../lib/space/office.ts');
  for (const y of [3200, 3260, 3300, 3340]) assert.equal(o.OFFICE.walkable({ x: o.OFFICE_GATE.x, y }), true, `게이트 가운데 ${y}`);
  assert.equal(o.nearGate({ x: 826, y: 3380 }), true, '바깥쪽 앞');
  assert.equal(o.nearGate({ x: 826, y: 3120 }), true, '안쪽 앞');
  assert.equal(o.nearGate(o.OFFICE_START), false, '들어오는 곳에 서 있으면 닫혀 있다');
  assert.equal(o.nearGate({ x: 826, y: 2900 }), false);
});

test('점심 룰렛: 메뉴 개수·룰렛 자리가 서버와 같고, 룰렛 앞에 설 수 있다', async () => {
  const [{ LUNCH, mapSearch }, srv, o] = await Promise.all([import('../lib/space/lunch.ts'), import('../chat-server/space.mjs'), import('../lib/space/office.ts')]);
  assert.equal(LUNCH.length, srv.LUNCH_COUNT, '메뉴를 더하면 chat-server LUNCH_COUNT도 같이');
  assert.equal(new Set(LUNCH.map((m) => m.name)).size, LUNCH.length, '같은 메뉴가 두 번 없다');
  assert.ok(new Set(LUNCH.map((m) => m.kind)).size >= 6, '한식·분식·중식·일식·양식·아시안 고루');
  assert.equal(o.OFFICE.walkable({ x: srv.OFFICE_LUNCH.x, y: srv.OFFICE_LUNCH.y + 90 }), true, '룰렛 앞');
  assert.equal(mapSearch(' 강남역 ', '제육볶음'), 'https://map.naver.com/p/search/' + encodeURIComponent('강남역 제육볶음'));
});

test('중세 왕국(GAME-81): 서버와 값이 같고, 성문에서 모든 자리·고양이·나가는 문에 걸어갈 수 있고, 마을 아래 문도 닿는다', async () => {
  const m = await import('../lib/space/medieval.ts');
  const n = await import('../lib/space/npcs.ts');
  assert.deepEqual(same('MEDIEVAL_AREA'), m.MEDIEVAL_AREA);
  assert.deepEqual(same('MEDIEVAL_START'), m.MEDIEVAL_START);
  assert.deepEqual(same('MEDIEVAL_EXIT'), m.MEDIEVAL_EXIT);
  assert.deepEqual(same('MEDIEVAL_OUTSIDE'), m.MEDIEVAL_OUTSIDE);
  assert.deepEqual(same('MEDIEVAL_DOOR'), world.DOORS.medieval);
  assert.equal(same('SPACE_COLLECTION').medieval, '중세 왕국');
  const reach = fill(m.MEDIEVAL, m.MEDIEVAL_START);
  const near = (s, d = 100) => reach.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < d);
  assert.ok(m.MEDIEVAL.walkable(m.MEDIEVAL_START));
  // 도서관 12 + 주점 12 + 분수 벤치 8 + 훈련장 6 + 왕좌의 뜰 8 + 왕좌 1
  assert.equal(m.MEDIEVAL.seats.length, 47);
  for (const s of m.MEDIEVAL.seats) assert.ok(near(s), JSON.stringify(s));
  assert.ok(near(m.MEDIEVAL_EXIT, m.MEDIEVAL_NEAR));
  assert.ok(!m.nearExit(m.MEDIEVAL_START), '들어오자마자 다시 나가지 않는다');
  // 좌석마다 앉는 높이(앉기 시험 seatmock.py 값). 바닥은 의자가 아니다
  const lift = (kind, i = 0) => { const p = m.MEDIEVAL.props.find((q) => q.kind === kind); const s = m.MEDIEVAL.seats.filter((q) => Math.abs(q.x - p.x) < 100 && Math.abs(q.y - p.y) < 80)[i]; return m.MEDIEVAL.chairLift(s); };
  assert.deepEqual(['mdesk', 'mtable', 'mbench', 'sbench', 'lbench', 'throne'].map((k) => lift(k)), [32, 34, 44, 74, 72, 32]);
  assert.equal(m.MEDIEVAL.chairLift(m.MEDIEVAL_START), null);
  assert.ok(m.MEDIEVAL.seats.some((s) => m.atThrone(s)), '왕좌는 실제 앉는 자리');
  // 고양이 여섯: 겹치지 않고, 자리 위에 서 있지 않고, 걸어가 말을 걸 수 있다
  assert.deepEqual(n.MEDIEVAL_NPC_IDS, ['archmage', 'scholar', 'knight', 'alchemist', 'librarian', 'apprentice']);
  assert.equal(n.npcsOf('medieval'), n.MEDIEVAL_NPCS);
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  for (const c of n.MEDIEVAL_NPCS) {
    assert.ok(files.includes(`'npc-${c.id}'`), c.id);
    assert.ok(m.MEDIEVAL.walkable(c), `${c.id} 빈 땅`);
    assert.ok(reach.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < n.TALK_DISTANCE - 20), `${c.id} 옆에 설 수 있다`);
    for (const s of m.MEDIEVAL.seats) assert.ok(Math.hypot(s.x - c.x, s.y - c.y) > 50, `${c.id} 자리 위`);
  }
  // 그림이 모두 업로드 목록에 있다(하나라도 없으면 마을 그림이 통째로 안 뜬다)
  // 경마장(GAME-202)만 저장소가 아니라 앱 파일(public/space)에서 읽는다
  for (const k of new Set(m.MEDIEVAL.props.map((p) => p.kind))) assert.ok(k === 'racecourse' ? existsSync(new URL('../public/space/racecourse.webp', import.meta.url)) : files.includes(`'${k}'`), k);
  assert.ok(files.includes("'mground'") && files.includes("'marchgate'"));
  // 구역은 겹치지 않고 이름이 있다
  for (const a of m.MEDIEVAL_ZONES) for (const b of m.MEDIEVAL_ZONES) if (a !== b) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${a.id}/${b.id}`);
  assert.equal(m.mzoneOf(m.MEDIEVAL_THRONE)?.id, 'throne');
  // 마을에서 중세 문과 나와서 서는 곳에 걸어갈 수 있고, 나와서 서는 곳은 문 위가 아니다
  const village = fill(world.VILLAGE, world.START);
  for (const s of [world.DOORS.medieval, m.MEDIEVAL_OUTSIDE]) assert.ok(village.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < 60), JSON.stringify(s));
  assert.ok(Math.hypot(m.MEDIEVAL_OUTSIDE.x - world.DOORS.medieval.x, m.MEDIEVAL_OUTSIDE.y - world.DOORS.medieval.y) > world.DOOR_NEAR, 'not back on the door');
  assert.equal(world.doorAt(world.DOORS.medieval), 'medieval');
});

test('중세 고양이 퀴즈는 중세 RPC로, 남은 퀴즈 목록에도 들어간다', () => {
  const api = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  assert.ok(api.includes("client.rpc('my_medieval_quiz_left')"));
  assert.ok(api.includes("MEDIEVAL_NPC_IDS.includes(body.npc) ? 'medieval_'"));
  const dlg = readFileSync(new URL('../components/space/QuizDialog.tsx', import.meta.url), 'utf8');
  assert.ok(dlg.includes('🏰 중세 왕국 식구라서 2배!'));
});

// 2026-12-31 사용자 「앞에 가면 이동말고 E키 누를때만 이동할수있게」(GAME-344): 문은 E나 누르기로만 들어간다
test('마을 문은 바로 앞까지 걸어갈 수 있고, 저절로 들어가지 않는다', async () => {
  const village = fill(world.VILLAGE, world.START);
  for (const [name, d] of Object.entries(world.DOORS)) {
    assert.ok(village.some(([x, y]) => Math.hypot(x - d.x, y - d.y) < 30), name);
    assert.equal(world.doorAt({ x: d.x + 60, y: d.y }), name);
  }
  const { readFileSync } = await import('node:fs');
  const room = readFileSync('components/space/SpaceRoom.tsx', 'utf8');
  const loop = room.slice(room.indexOf('const gate: Door | null'), room.indexOf('setNearRoulette('));
  assert.ok(loop.length > 500);
  assert.doesNotMatch(loop, /openDoor\.current\(|enterHouse\.current\(/);
  // 드래곤을 타고 달려도 마을 서버가 받는 빠르기(RUN×1.3) 안
  assert.ok(world.RUN * world.RIDE_BOOST < world.RUN * 1.3);
});

// 2026-12-31 사용자 「마을게시판도 원래 눌렸는데 지금 안눌려」(GAME-344): 옛 좌표가 화면 코드에 남아 금빛과 누르기가 꺼졌다
test('누르는 물건은 화면 코드에 좌표를 숫자로 적지 않고, 실제 놓인 물건과 자리가 같다', async () => {
  const { readFileSync } = await import('node:fs');
  const room = readFileSync('components/space/SpaceRoom.tsx', 'utf8');
  assert.doesNotMatch(room, /p\.[xy] === \d{3,}/);
  assert.doesNotMatch(room, /mailLabel[^\n]{0,120}(left|top): \d{3,}/);
  const has = (kind, at) => assert.ok(world.VILLAGE.props.some((p) => p.kind === kind && p.x === at.x && p.y === at.y), kind);
  has('board', world.BOARD_AT); has('kiosk', world.KIOSK_AT); has('mailbox', world.MAILBOX); has('gallery', world.GALLERY); has('fountain', world.FOUNTAIN); has('questboard', world.QUEST_BOARD);
  const { BOARD } = await import('../lib/space/screen.ts');
  const stage = world.VILLAGE.props.find((p) => p.kind === 'stage');
  assert.ok(BOARD.z > stage.y && BOARD.z < stage.y + 10, '전광판은 무대 바로 앞에 그린다');
});

// 운영 빌드가 한 규칙 안의 translate를 transform과 합치다 지운 적이 있다(내 모습 드래곤이 오른쪽으로 밀림, 2026-12-04)
test('CSS 한 규칙에 translate와 transform을 같이 쓰지 않는다', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  for (const dir of ['components/space', 'components/characters']) {
    for (const f of readdirSync(new URL(`../${dir}`, import.meta.url)).filter((n) => n.endsWith('.css'))) {
      const css = readFileSync(new URL(`../${dir}/${f}`, import.meta.url), 'utf8');
      for (const rule of css.split('}')) assert.ok(!(/(^|[;{\s])translate:/.test(rule) && /(^|[;{\s])transform:/.test(rule)), `${f}: ${rule.trim().slice(0, 120)}`);
    }
  }
});

// 2026-12-04 「설명은 탭에 맞게 바뀌는 게 낫지 않나」: 명예의 전당 아래 설명은 고른 탭의 설명만 보여 준다
test('명예의 전당 설명은 탭마다 따로 있다', () => {
  const src = readFileSync(new URL('../components/space/BoardDialog.tsx', import.meta.url), 'utf8');
  for (const key of ['study', 'catch', 'duel', 'focus']) assert.match(src, new RegExp(`key: "${key}"[^\n]*about: "[^"]{10,}"`));
  assert.match(src, /MVP\.find\(\(x\) => x\.key === kind\)!\.about/);
});

// 2026-12-04 「머리 위 왕관 적용 안 됐네」: 너비 0인 사람 칸 안의 그림은 max-width를 풀어야 보인다
test('머리 위 왕관은 max-width를 풀어 0px로 줄지 않는다', () => {
  const css = readFileSync(new URL('../components/space/SpaceRoom.module.css', import.meta.url), 'utf8');
  assert.match(css, /\.headCrown \{[^}]*max-width: none/);
});

// 2026-12-05 「모바일로 축소하니까 엄청 깜빡거린다」: 두 손가락으로 줄이는 중에는 판을 다시 굽지 않는다
test('두 손가락 확대 중에는 마을 판을 다시 그리지 않는다', async () => {
  const { shouldRebake, REBAKE_WAIT } = await import('../lib/space/zoom.ts');
  const z = { want: 0.6, now: 0.6, pinch: true, at: 1000 };
  assert.equal(shouldRebake(z, 5000), false, '손가락이 닿아 있으면 안 굽는다');
  assert.equal(shouldRebake({ ...z, pinch: false }, 1000 + REBAKE_WAIT - 1), false, '뗀 직후엔 기다린다');
  assert.equal(shouldRebake({ ...z, pinch: false }, 1000 + REBAKE_WAIT), true, '잠시 그대로면 한 번 굽는다');
  assert.equal(shouldRebake({ ...z, pinch: false, now: 0.7 }, 9000), false, '아직 따라가는 중이면 안 굽는다');
});

test('판타지 모험대(2026-12-06): 서버와 값이 같고, 아치에서 모든 자리·의뢰판·나가는 문에 걸어가고, 중세 왕국 아래 문도 닿는다', async () => {
  const f = await import('../lib/space/fantasy.ts');
  const md = await import('../lib/space/medieval.ts');
  for (const k of ['AREA', 'START', 'EXIT', 'OUTSIDE', 'DOOR']) assert.deepEqual(same(`FANTASY_${k}`), f[`FANTASY_${k}`], k);
  assert.match(server, /fantasy: \{[^}]*parent: 'medieval'/, '판타지의 바깥은 중세 왕국');
  const reach = fill(f.FANTASY, f.FANTASY_START);
  const near = (s, d = 100) => reach.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < d);
  // 길드 12 + 길드장 1 + 모닥불 8 + 별의 탑 12 + 샘 4 + 버섯 6
  assert.equal(f.FANTASY.seats.length, 43);
  for (const s of f.FANTASY.seats) assert.ok(near(s), JSON.stringify(s));
  assert.ok(near(f.FANTASY_EXIT, f.FANTASY_NEAR));
  assert.ok(near(f.QUEST_BOARD, 60), '의뢰판 앞');
  assert.ok(reach.some(([x, y]) => f.nearSpiritWorkshop({ x, y })), '정령 공방 문 앞에 걸어갈 수 있다');
  assert.ok(f.nearSpiritWorkshop({ x: 2150, y: 2890 }));
  assert.ok(!f.nearSpiritWorkshop({ x: 2150, y: 2820 }), '건물 뒤에서는 열리지 않는다');
  assert.ok(!f.nearSpiritWorkshop({ x: 2950, y: 2890 }), '여우 상점 앞에서는 열리지 않는다');
  assert.ok(!f.nearExit(f.FANTASY_START), '들어오자마자 다시 나가지 않는다');
  assert.ok(f.nearExit(f.FANTASY_EXIT));
  assert.ok(f.nearFantasyDoor(f.FANTASY_DOOR));
  for (const dy of [-400, 400]) {
    assert.ok(!f.nearExit({ ...f.FANTASY_EXIT, y: f.FANTASY_EXIT.y + dy }));
    assert.ok(!f.nearFantasyDoor({ ...f.FANTASY_DOOR, y: f.FANTASY_DOOR.y + dy }));
  }
  assert.ok(f.FANTASY.seats.some((s) => f.atGuildSeat(s)), '길드장 의자는 실제 앉는 자리');
  // 앉는 높이(사용자가 후보 그림에서 고른 값을 코드 기준으로 옮긴 것)
  const lift = (kind) => { const p = f.FANTASY.props.find((q) => q.kind === kind); const s = f.FANTASY.seats.filter((q) => Math.abs(q.x - p.x) < 100 && Math.abs(q.y - p.y) < 80)[0]; return f.FANTASY.chairLift(s); };
  assert.deepEqual(['gtable', 'sdesk', 'stump', 'logbench', 'stbench', 'owlchair'].map(lift), [60, 46, 58, 72, 48, 48]);
  // 그림은 판타지 목록에 모두 있고, 마을 필수 목록(VILLAGE_FILES)에는 넣지 않는다(관리자만 받는다)
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  const list = files.match(/FANTASY_FILES = \[([^\]]+)\]/)[1];
  for (const k of new Set(f.FANTASY.props.map((p) => p.kind))) assert.ok(list.includes(`'${k}'`), k);
  assert.ok(list.includes("'fground'"));
  for (const a of f.FANTASY_ZONES) for (const b of f.FANTASY_ZONES) if (a !== b) assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${a.id}/${b.id}`);
  assert.equal(f.fzoneOf(f.QUEST_BOARD)?.id, 'guild');
  // 중세 왕국에서 판타지 문과 나와서 서는 곳에 걸어갈 수 있고, 나와서 서는 곳은 문 위가 아니다
  const kingdom = fill(md.MEDIEVAL, md.MEDIEVAL_START);
  for (const s of [f.FANTASY_DOOR, f.FANTASY_OUTSIDE]) assert.ok(kingdom.some(([x, y]) => Math.hypot(x - s.x, y - s.y) < 60), JSON.stringify(s));
  assert.ok(!f.nearFantasyDoor(f.FANTASY_OUTSIDE), 'not back on the door');
  // 숲 동물 여섯: 그림이 판타지 목록에 있고, 빈 땅에 서 있고, 옆에 걸어가 말을 걸 수 있고, 자리 위가 아니다
  const n = await import('../lib/space/npcs.ts');
  assert.deepEqual(n.FANTASY_NPC_IDS, ['owlmaster', 'owlclerk', 'foxmerchant', 'foxmage', 'rabbitscout', 'rabbithealer']);
  assert.equal(n.npcsOf('fantasy'), n.FANTASY_NPCS);
  for (const c of n.FANTASY_NPCS) {
    assert.ok(list.includes(`'npc-${c.id}'`), c.id);
    assert.ok(f.FANTASY.walkable(c), `${c.id} 빈 땅`);
    assert.ok(reach.some(([x, y]) => Math.hypot(x - c.x, y - c.y) < n.TALK_DISTANCE - 20), `${c.id} 옆에 설 수 있다`);
    for (const s of f.FANTASY.seats) assert.ok(Math.hypot(s.x - c.x, s.y - c.y) > 50, `${c.id} 자리 위`);
  }
});

test('오늘의 의뢰판(2026-12-06): 마을 자습관 왼쪽 가판대 자리에 있고, 앞 가로등은 치웠고, 광장에서 걸어가 앞에 설 수 있다', () => {
  const board = world.VILLAGE.props.find((p) => p.kind === 'questboard');
  assert.deepEqual({ x: board.x, y: board.y }, world.QUEST_BOARD);
  assert.ok(!world.VILLAGE.props.some((p) => p.kind === 'kiosk' && p.x === 2980 && p.y === 500), '바꾼 가판대는 없다');
  assert.ok(!world.VILLAGE.props.some((p) => p.kind === 'lamp' && p.x === 2900 && p.y === 620), '잘 보이게 가로등을 뺐다');
  const reach = fill(world.VILLAGE, world.START);
  assert.ok(reach.some(([x, y]) => Math.hypot(x - world.QUEST_BOARD.x, y - world.QUEST_BOARD.y - 20) < 100), '의뢰판 앞에 설 수 있다');
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  assert.ok(files.match(/VILLAGE_FILES = \[[^\]]+\]/)[0].includes("'questboard'"), '마을 그림 목록(업로드 뒤 배포)');
});

// 판타지 시냇물 다리(2026-12-07 사용자 「다리가 왜이래」): 물이 세로로 꺾이는 굽이에 놓인 다리 위로만 건너고, 예전 자리(물가)로는 못 건넌다
test('판타지 시냇물은 다리 위로만 건넌다', async () => {
  const {FANTASY} = await import('../lib/space/fantasy.ts');
  const bridge = FANTASY.props.find((p) => p.kind === 'logbridge');
  assert.deepEqual([bridge.x, bridge.y], [4370, 3020]);
  for (let x = 4150; x <= 4620; x += 10) assert.ok(FANTASY.walkable({x, y: 2965}), `다리 위 ${x}`);
  for (let y = 3110; y <= 3290; y += 10) assert.ok(!FANTASY.walkable({x: 3900, y}), `예전 다리 자리 ${y}`);
  for (const x of [4350, 4450]) for (const y of [2880, 3100]) assert.ok(!FANTASY.walkable({x, y}), `다리 옆 물 ${x},${y}`);
});

test('판타지 다리 그림을 눌러 건너고 캐릭터 발이 다리 데크를 따른다', async () => {
  const { FANTASY, fantasyBridgeLift, fantasyBridgeTarget } = await import('../lib/space/fantasy.ts');
  const center = { x: 4370, y: 2965 };
  assert.equal(fantasyBridgeLift(center), 72);
  for (let x = 4230; x <= 4510; x += 10) {
    const ground = { x, y: center.y };
    const deck = { x, y: ground.y - fantasyBridgeLift(ground) };
    assert.ok(fantasyBridgeLift(ground) > 0);
    assert.ok(FANTASY.walkable(ground));
    assert.deepEqual(fantasyBridgeTarget(deck), ground);
  }
  for (const p of [{ x: 4220, y: 2965 }, { x: 4520, y: 2965 }, { x: 4370, y: 2820 }, { x: 4370, y: 3050 }]) {
    assert.equal(fantasyBridgeLift(p), 0);
    assert.deepEqual(fantasyBridgeTarget(p), p);
  }
});

test('의뢰판 이동하기 자리는 마을 서버와 같고 걸을 수 있는 곳이다', async () => {
  const {QUEST_SPOTS} = await import('../lib/space/questSpots.ts');
  const {VILLAGE} = world;
  const {MEDIEVAL} = await import('../lib/space/medieval.ts');
  const {FANTASY} = await import('../lib/space/fantasy.ts');
  const {OFFICE} = await import('../lib/space/office.ts');
  const maps = {village: VILLAGE, office: OFFICE, medieval: MEDIEVAL, fantasy: FANTASY};
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  for (const [key, s] of Object.entries(QUEST_SPOTS)) {
    assert.ok(server.includes(`${key}: { place: '${s.place}', x: ${s.x}, y: ${s.y} }`), `서버 자리 ${key}`);
    for (const [dx, dy] of [[0, 0], [-20, -10], [20, 10], [-20, 10], [20, -10]]) assert.ok(maps[s.place].walkable({x: s.x + dx, y: s.y + dy}), `${key} ${dx},${dy}`);
  }
});

test('사진 찍는 동안에는 겹겹 빛 필터·별 꼬리·움직임을 끈다', () => {
  const css = readFileSync(new URL('../components/space/SpaceRoom.module.css', import.meta.url), 'utf8');
  const cap = readFileSync(new URL('../lib/space/capture.ts', import.meta.url), 'utf8');
  assert.match(css, /\.village\[data-shooting\] \.prop\[data-click="true"\] \{ filter: none !important; \}/);
  assert.match(css, /\.village\[data-shooting\] \.trail \{ display: none !important; \}/);
  assert.match(cap, /view\.dataset\.shooting = "1"/);
  assert.match(cap, /finally \{[^}]*delete view\.dataset\.shooting/);
});

test('모닥불 캠프: 광장 벤치에 앉은 사람 수로 불이 커진다', async () => {
  const {FANTASY, campfireLevel, campfireSitters} = await import('../lib/space/fantasy.ts');
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 8].map(campfireLevel), [0, 0, 1, 1, 2, 2, 3, 3]);
  const benches = FANTASY.seats.filter((s) => s.x >= 1900 && s.x < 3100 && s.y >= 1300 && s.y < 2300);
  assert.equal(benches.length, 8);
  const sat = benches.map((s) => ({ ...s, place: 'fantasy', sit: true }));
  assert.equal(campfireSitters(sat), 8);
  assert.equal(campfireSitters([{ ...sat[0], sit: false }, { ...sat[1], place: 'village' }, { x: 4100, y: 1900, place: 'fantasy', sit: true }]), 0);
  const room = readFileSync(new URL('../components/space/SpaceRoom.tsx', import.meta.url), 'utf8');
  assert.match(room, /campfireLevel\(n\)/);
  const {CAMPFIRE_LOOKS} = await import('../lib/space/fantasy.ts');
  assert.deepEqual(CAMPFIRE_LOOKS.map((l) => l.file), ['campfire', 'campfire2', 'campfire3', 'campfire4']);
  const files = readFileSync(new URL('../lib/characters/files.ts', import.meta.url), 'utf8');
  for (const l of CAMPFIRE_LOOKS) assert.match(files, new RegExp(`'${l.file}'`));
});

test('의뢰판은 오늘의 의뢰·이번 주 의뢰를 탭으로 나눠 보여준다(2026-12-07)', () => {
  const src = readFileSync(new URL('../components/space/QuestDialog.tsx', import.meta.url), 'utf8');
  assert.match(src, /role="tablist"/);
  assert.match(src, /☀️ 오늘의 의뢰/);
  assert.match(src, /🗓️ 이번 주 의뢰/);
  assert.match(src, /shown === "day"/);
  assert.match(src, /shown === "week"/);
});

test('용을 타면 몸 폭(half)만큼 부품에 먼저 닿는다', () => {
  const map = world.buildMap([{ kind: 'bench', x: 500, y: 500 }], { left: 0, top: 0, right: 1000, bottom: 1000 });
  const b = map.props[0].block;
  const y = (b.top + b.bottom) / 2;
  const start = { x: b.left - 120, y };
  // 맨몸: 발 한 점이라 120px 오른쪽으로 가도 막히지 않는다(옆 여유 18 밖)
  assert.deepEqual(map.stepTo(start, 60, 0), { x: start.x + 60, y });
  // 탔으면(반폭 100) 몸 끝이 벤치에 닿아 멈춘다
  assert.deepEqual(map.stepTo(start, 60, 0, 100), start);
  // 이미 겹친 자리에서는 빠져나갈 수 있다
  const inside = { x: b.left - 50, y };
  assert.notDeepEqual(map.stepTo(inside, -10, 0, 100), inside);
});

test('team call (GAME-167): the server HQ box matches the fantasy 작전본부 zone, and only seated HQ members may call', async () => {
  const { readFile } = await import('node:fs/promises');
  const server = await readFile(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  const client = await readFile(new URL('../lib/space/fantasy.ts', import.meta.url), 'utf8');
  const zone = client.match(/id: 'guild', name: '작전본부', left: (\d+), right: (\d+), top: (\d+), bottom: (\d+)/);
  const hq = server.match(/const HQ = \{ left: (\d+), right: (\d+), top: (\d+), bottom: (\d+) \}/);
  assert.ok(zone && hq);
  assert.deepEqual(hq.slice(1), zone.slice(1));
  const handler = server.slice(server.indexOf("socket.on('summon:team'"), server.indexOf("socket.on('summon:answer'"));
  assert.match(handler, /me\.place !== 'fantasy' \|\| !me\.sit/);
  assert.match(handler, /pids\.length > 9/);
  // 2026-12-22 GAME-247: 존을 연 사람이 부르면 아직 못 연 팀원도 손님으로 온다
  assert.match(handler, /mayCome\(you, me, 'fantasy'\)/);
  assert.match(server, /const mayCome = \(you, host, zone\) => mayEnter\(you, zone\) \|\| canHost\(host, zone\)/);
});
