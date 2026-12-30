import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { io } from 'socket.io-client';
import { createChatServer } from './server.mjs';
import { createScreen } from './screen.mjs';
import { createSpiritTraces, observeTracePosition, TRACE_LIFETIME, TRACE_WINDOW } from './spirit-trace.mjs';
import { createHash as hash } from 'node:crypto';
import { BASE, SLOT, STAY, appearAt, callCode, callOf, chainCode, chainEnd, drift, slotOf } from './bot.mjs';
import { AREA, FANTASY_DOOR, FANTASY_EXIT, FANTASY_OUTSIDE, FANTASY_START, MEDIEVAL_START, OFFICE_AREA, OFFICE_BOSS_SEAT, OFFICE_DOOR, OFFICE_EXIT, OFFICE_OUTSIDE, OFFICE_START, QUIET, ROOM_SIZE, isQuiet, readBuffs, verifySpaceTicket, MARKET_SPOT, marketOn } from './space.mjs';

const secret = 'local-test-only-secret-'.repeat(3), origin = 'http://127.0.0.1:3311';
const actor = (n, more = {}) => ({ id: createHash('sha256').update(String(n)).digest('hex'), name: `학생${n}`, char: 4, costume: '', admin: false, exp: Date.now() + 60000, ...more });
const sign = (a, key = secret) => { const d = Buffer.from(JSON.stringify(a)).toString('base64url'); return `${d}.${createHmac('sha256', key).update(`space:${d}`).digest('base64url')}`; };
const once = (s, e, ok = () => true) => new Promise((res, rej) => { const t = setTimeout(() => rej(Error(`${e} timeout`)), 6000); const h = (d) => { if (!ok(d)) return; clearTimeout(t); s.off(e, h); res(d); }; s.on(e, h); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// 집 출입(GAME-222): 사이트(lib/space/houseEntry.ts)와 같은 방식으로 서명한 들어가기 표 · 출입 표
const signAs = (kind, d) => { const data = Buffer.from(JSON.stringify(d)).toString('base64url'); return `${data}.${createHmac('sha256', secret).update(`${kind}:${data}`).digest('base64url')}`; };
const hpass = (a, house) => signAs('hpass', { id: a.id, house, exp: Date.now() + 120000 });

async function start(space, memory) {
  const server = createChatServer({ join: async () => {}, snapshot: async () => ({}), command: async () => {}, ...(memory && { recall: async (k) => structuredClone(memory.get(k) ?? null), remember: async (k, v) => { memory.set(k, structuredClone(v)); } }) }, { secret, origins: [origin], space });
  await new Promise((r) => server.http.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.http.address().port}/space`, sockets = [];
  const open = (ticket, from = origin, place) => { const s = io(url, { auth: { ticket, place }, transports: ['websocket'], extraHeaders: { Origin: from }, autoConnect: false, reconnection: false, forceNew: true }); sockets.push(s); return s; };
  const enter = async (a, place) => { const s = open(sign(a), origin, place); const w = once(s, 'welcome'); s.connect(); return { s, ...(await w) }; };
  return { open, enter, server, stop: async () => { sockets.forEach((s) => s.disconnect()); await server.close(); } };
}
async function refuse(s) { const r = once(s, 'connect_error'); s.connect(); return (await r).message; }

test('ticket: only a fresh, well formed space ticket with the right key', () => {
  assert.equal(verifySpaceTicket(sign(actor(1)), secret).char, 4);
  const chatStyle = (a) => { const d = Buffer.from(JSON.stringify(a)).toString('base64url'); return `${d}.${createHmac('sha256', secret).update(d).digest('base64url')}`; };
  for (const bad of [undefined, '', 'a.b', chatStyle(actor(1)), sign(actor(1), 'x'.repeat(40)), sign(actor(1, { char: 0 })), sign(actor(1, { char: 118 })), sign(actor(1, { name: ' ' })), sign(actor(1, { costume: '../x' })), sign(actor(1, { pet: '../x' })), sign(actor(1, { pet: 3 })), sign(actor(1, { pet: 'mars5' })), sign(actor(1, { pet: 'mars33' })), sign(actor(1, { admin: 'yes' })), sign(actor(1, { exp: Date.now() - 1 }))]) {
    assert.throws(() => verifySpaceTicket(bad, secret));
  }
  // 101 테리(주인 전용 마스터)도 들어온다
  assert.equal(verifySpaceTicket(sign(actor(1, { char: 117 })), secret).char, 117);
  // 열린 공간: 예전 입장권은 빈 목록, 이상한 값은 거절
  assert.deepEqual(verifySpaceTicket(sign(actor(1)), secret).spaces, []);
  assert.deepEqual(verifySpaceTicket(sign(actor(1, { spaces: ['office'] })), secret).spaces, ['office']);
  for (const spaces of ['office', [1], ['Office'], ['../x']]) assert.throws(() => verifySpaceTicket(sign(actor(1, { spaces })), secret));
});

test('spirit traces are shared and fresh viewers receive remaining lifetime', async () => {
  const t = await start();
  try {
    const planter = actor('planter', { admin: true });
    const a = await t.enter(planter, 'fantasy');
    const watched = await t.enter(actor('watched', { admin: true }), 'fantasy');
    const { x, y } = a.people.find((p) => p.pid === a.me);
    const makeTrace = (account, element = 'wood', id = '00000000-0000-4000-8000-000000000001') => {
      const mark = { account, id, element, place: 'fantasy', x, y, exp: Date.now() + 5000 };
      const d = Buffer.from(JSON.stringify(mark)).toString('base64url');
      return `${d}.${createHmac('sha256', secret).update(`space:trace:${d}`).digest('base64url')}`;
    };
    const ignored = await a.s.emitWithAck('spirit:plant', makeTrace(actor('wrong').id));
    assert.equal(ignored.ok, false);
    assert.deepEqual(a.spiritQuota, { remaining: 5, limit: 5 });
    const quotaUpdate = once(a.s, 'spirit:quota');
    const update = once(watched.s, 'spirit:traces');
    const ownUpdate = once(a.s, 'spirit:traces');
    const receipt = await a.s.emitWithAck('spirit:plant', makeTrace(planter.id));
    const shared = await update;
    assert.deepEqual(await quotaUpdate, { remaining: 4, limit: 5 });
    assert.deepEqual({ ...receipt, traces: undefined }, { ok: true, remaining: 4, limit: 5, traces: undefined });
    assert.equal(receipt.traces.length, 1);
    assert.equal(receipt.traces[0].id, shared.added.id);
    assert.equal((await ownUpdate).added.id, shared.added.id);
    assert.deepEqual(shared.added, { id: '00000000-0000-4000-8000-000000000001', element: 'wood', place: 'fantasy', x, y, left: TRACE_LIFETIME });
    const follow = await t.enter(actor('later'));
    assert.equal(follow.spiritTraces[0].id, shared.added.id);
    assert.ok(follow.spiritTraces[0].left <= TRACE_LIFETIME);
    // 수생목: 이미 접속한 관전자에게 같은 id의 연장 이벤트가 오고, 새 관전자도 같은 만료를 받는다.
    const boosted = once(watched.s, 'spirit:traces', (event) => event.added.id === shared.added.id);
    const reaction = once(watched.s, 'spirit:reaction');
    const boostReceipt = await a.s.emitWithAck('spirit:plant', makeTrace(planter.id, 'water', '00000000-0000-4000-8000-000000000002'));
    assert.equal(boostReceipt.ok, true);
    assert.equal(boostReceipt.absorbed, true);
    assert.equal(boostReceipt.traces.length, 1);
    assert.equal(boostReceipt.traces.find(trace => trace.id === shared.added.id).boosted, true);
    const renewed = (await boosted).added;
    assert.equal((await reaction)[0].kind, 'generate');
    assert.equal(renewed.boosted, true);
    assert.ok(renewed.left > TRACE_LIFETIME && renewed.left <= TRACE_LIFETIME + 60_000);
    const reconnect = await t.enter(actor('after-boost'));
    const restored = reconnect.spiritTraces.find((trace) => trace.id === shared.added.id);
    assert.ok(restored.left > TRACE_LIFETIME && restored.left <= renewed.left);
    assert.equal(restored.boosted, true);
    // 상극은 한 방향만(2026-12-14 f95ba14 「상극도 한방향이어야하는거 알지?」): 기존 목 옆에 토를 심어도 막지 않고 둘 다 남으며, 반응도 없다
    const observerReactions = [], ownReactions = [];
    watched.s.on('spirit:reaction', (event) => observerReactions.push(event));
    a.s.on('spirit:reaction', (event) => ownReactions.push(event));
    const reverse = await a.s.emitWithAck('spirit:plant', makeTrace(planter.id, 'earth', '00000000-0000-4000-8000-000000000003'));
    assert.equal(reverse.ok, true);
    assert.deepEqual(reverse.traces.map((trace) => trace.element).sort(), ['earth', 'wood']);
    await new Promise(resolve => setTimeout(resolve, 40));
    assert.equal(observerReactions.length, 0);
    assert.equal(ownReactions.length, 0);
  } finally { await t.stop(); }
});

test('spirit traces have no hourly limit: only five stay, the oldest goes first, and the spring keeps ten for an hour', () => {
  const system = createSpiritTraces();
  const position = { place: 'village', x: 2100, y: 1500 };
  const plant = (id, now) => system.plant('room', { ...position, id: 'a' }, { ...position, id, element: 'wood' }, now);
  for (let i = 0; i < 5; i++) assert.equal(plant(String(i), 1000 + i).remaining, 4 - i);
  // 서른 번을 더 심어도 막히지 않는다. 늘 다섯 개만 남는다
  for (let i = 5; i < 35; i++) {
    const result = plant(String(i), 1000 + i);
    assert.equal(result.ok, true);
    assert.equal(result.replaced, true);
    assert.deepEqual(result.removed, [String(i - 5)]);
    assert.deepEqual([result.remaining, result.limit], [0, 5]);
  }
  assert.equal(system.snapshot('room', 1040).length, 5);
  // 같은 표를 다시 보내면 한 번만 심는다
  assert.deepEqual(plant('34', 1041), { ok: true, remaining: 0, limit: 5 });
  // 다 사라진 뒤에도 바로 심을 수 있다
  const later = 1040 + TRACE_LIFETIME;
  assert.equal(system.snapshot('room', later).length, 0);
  assert.deepEqual(system.quota('a', later), { remaining: 5, limit: 5 });
  assert.deepEqual([plant('fresh', later).ok, plant('fresh2', later + 1).remaining], [true, 3]);
  // 샘을 지나가기만 해서는 늘지 않는다. E로 받으면 1시간 동안 10개
  observeTracePosition({ id: 'a', place: 'fantasy', x: 1901, y: 1050 }, later + 2);
  assert.equal(system.quota('a', later + 2).limit, 5);
  system.spring('a', later + 2);
  assert.deepEqual(system.quota('a', later + 3), { remaining: 8, limit: 10 });
  for (let i = 0; i < 8; i++) assert.equal(plant(`s${i}`, later + 10 + i).replaced, undefined);
  assert.equal(system.snapshot('room', later + 20).length, 10);
  assert.deepEqual(plant('eleventh', later + 21).removed, ['fresh']);
  // 기운이 끝나면 다음에 심을 때 다섯 개로 줄어든다(여기서는 5분이 지나 이미 다 사라졌다)
  assert.equal(system.quota('a', later + 2 + TRACE_WINDOW).limit, 5);
});

test('the oldest trace is replaced even when it was left in another room', () => {
  const system = createSpiritTraces();
  const point = { place: 'fantasy', x: 2300, y: 1600 };
  const plant = (room, account, id, now) => system.plant(room, { ...point, id: account }, { ...point, id, element: 'wood' }, now);
  plant('original', 'other', 'other', 750);
  for (let i = 1; i <= 5; i++) plant(i === 1 ? 'original' : 'next', 'a', String(i), 1000 + i);
  assert.deepEqual(system.snapshot('original', 1100).map((trace) => trace.id), ['other', '1']);
  const sixth = plant('next', 'a', '6', 1201);
  assert.deepEqual(sixth.removedElsewhere, ['1']);
  assert.deepEqual(sixth.removed, []);
  assert.deepEqual(plant('next', 'a', '7', 1202).removed, ['2']);
  assert.deepEqual(system.snapshot('original', 1203).map((trace) => trace.id), ['other']);
  assert.deepEqual(system.snapshot('next', 1203).map((trace) => trace.id), ['3', '4', '5', '6', '7']);
  assert.equal(plant('next', 'other', 'second', 1203).remaining, 3);
});

test('water controls fire, while fire generates earth', () => {
  const system = createSpiritTraces();
  const plant = (id, element, x, account = id) => {
    const position = { place: 'village', x, y: 1500 };
    return system.plant('room', { ...position, id: account }, { ...position, id, element }, 1000);
  };
  assert.equal(plant('fire1', 'fire', 2100).ok, true);
  assert.equal(plant('fire2', 'fire', 2300).ok, true);
  assert.deepEqual(plant('water', 'water', 2150).removed, ['fire1']);
  // 기존 물 옆에 불은 거꾸로라 막지 않고 둘 다 남는다(2026-12-14 상극도 한 방향만)
  const sideFire = plant('side-fire', 'fire', 2150, 'other');
  assert.equal(sideFire.ok, true);
  assert.deepEqual(sideFire.removed, []);
  assert.equal(plant('far-fire', 'fire', 2500, 'other').remaining, 3);
  // 상생도 한 방향만(2026-12-14 ac9a712): 기존 불 옆에 흙은 거꾸로라 따로 남는다. 나무는 흙을 이기고(목극토) 불을 키운다(목생화, 흡수 · 1분 연장)
  const earth = plant('earth', 'earth', 2300);
  assert.deepEqual(earth.removed, []);
  assert.equal(earth.absorbed, undefined);
  assert.equal(earth.added.element, 'earth');
  const wood = plant('wood', 'wood', 2300);
  assert.equal(wood.absorbed, true);
  assert.deepEqual(wood.removed, ['earth']);
  assert.equal(wood.added, undefined);
  assert.equal(wood.updated[0].left, TRACE_LIFETIME + 60_000);
  assert.deepEqual(system.snapshot('room', 1001).map(({ element }) => element), ['fire', 'water', 'fire', 'fire']);
});

test('people meet, move, talk, cheer and leave; account ids stay on the server', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a'));
    const joined = once(a.s, 'join');
    const b = await t.enter(actor('b', { char: 97, costume: 'xmas2026', name: '토리' }));
    const j = await joined;
    assert.deepEqual([j.name, j.char, j.costume], ['토리', 97, 'xmas2026']);
    assert.deepEqual([b.people.length, b.stats.people, b.room], [2, 2, 1]);
    assert.deepEqual(Object.keys(j).sort(), ['char', 'costume', 'focus', 'go', 'left', 'name', 'pet', 'pid', 'place', 'sit', 'x', 'y']);
    await wait(400);
    const from = a.people.find((p) => p.pid === a.me);
    const moved = once(b.s, 'moves', (m) => m.some((x) => x[0] === a.me));
    a.s.emit('move', { x: from.x + 40, y: from.y, go: true, left: false });
    const m = (await moved).find((x) => x[0] === a.me);
    assert.ok(Math.abs(m[1] - (from.x + 40)) < 3 && m[4] === 1);
    // 보는 방향: 안 보내면 옆(0), 뒤를 보고 멈추면 남에게 뒤(2)로 전하고, 새로 들어온 사람도 뒷모습으로 본다
    assert.equal(m[5], 0);
    const turned = once(b.s, 'moves', (l) => l.some((x) => x[0] === a.me && x[5] === 2));
    a.s.emit('move', { x: from.x + 40, y: from.y - 4, go: false, left: false, face: 'back' });
    assert.equal((await turned).find((x) => x[0] === a.me)[4], 0);
    a.s.emit('move', { x: from.x + 40, y: from.y - 4, go: false, left: false, face: 'upside' });
    const c = await t.enter(actor('c'));
    assert.equal(c.people.find((p) => p.pid === a.me).face, 'back');
    c.s.disconnect();
    const heard = once(b.s, 'say');
    assert.equal((await a.s.emitWithAck('say', '  안녕\n하세요 ')).ok, true);
    assert.deepEqual(await heard, { pid: a.me, text: '안녕 하세요', place: 'village' });
    const cheered = once(a.s, 'cheer');
    b.s.emit('cheer', 'nobody'); b.s.emit('cheer', b.me); b.s.emit('cheer', a.me);
    assert.deepEqual(await cheered, { from: b.me, to: a.me });
    // 꼬마 AI를 잡은 사람에게 축하(GAME-85): 같은 길, kind만 붙는다. 모르는 kind는 그냥 응원
    const congrats = once(a.s, 'cheer', (c) => c.kind === 'congrats');
    b.s.emit('cheer', a.me, 'congrats');
    assert.deepEqual(await congrats, { from: b.me, to: a.me, kind: 'congrats' });
    const plain = once(a.s, 'cheer');
    b.s.emit('cheer', a.me, 'x');
    assert.deepEqual(await plain, { from: b.me, to: a.me });
    const left = once(b.s, 'leave');
    a.s.disconnect();
    assert.equal(await left, a.me);
  } finally { await t.stop(); }
});

test('focus: shown to everyone, quiet while focusing, ends on walking, counts together', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b'));
    for (const bad of [{ topic: 99, minutes: 25 }, { topic: 1, minutes: 5 }, 'x', {}]) a.s.emit('focus', bad);
    const seen = once(b.s, 'focus', (f) => f.focus), count = once(b.s, 'stats', (s) => s.focusing === 1);
    a.s.emit('focus', { topic: 2, minutes: 25 });
    const f = await seen;
    assert.deepEqual([f.pid, f.focus.topic, f.focus.minutes], [a.me, 2, 25]);
    await count;
    assert.match((await a.s.emitWithAck('say', '안녕')).error, /집중/);
    const person = [...t.server.space.rooms[0].people.values()].find((p) => p.pid === a.me);
    person.since -= 10 * 60 * 1000;
    const ended = once(b.s, 'focus', (x) => x.focus === null), total = once(b.s, 'stats', (s) => s.focusing === 0);
    a.s.emit('move', { x: person.x + 5, y: person.y, go: true, left: false });
    await ended;
    assert.equal((await total).minutes, 10);
  } finally { await t.stop(); }
});

test('moves that arrive bunched together do not pull you back', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a'));
    const from = a.people[0];
    let pulled = false;
    a.s.on('place', () => { pulled = true; });
    await wait(300);
    // 걸음 6개(한 번에 48px, 0.1초어치)가 한꺼번에 도착
    for (let i = 1; i <= 6; i++) a.s.emit('move', { x: from.x + i * 48, y: from.y, go: true });
    await wait(300);
    const p = [...t.server.space.rooms[0].people.values()][0];
    assert.equal(pulled, false);
    assert.equal(p.x, from.x + 288);
  } finally { await t.stop(); }
});

test('no teleporting, no leaving the village, no talking in the quiet places', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a'));
    const from = a.people[0], place = once(a.s, 'place');
    a.s.emit('move', { x: from.x + 5000, y: from.y, go: true });
    assert.ok((await place).x - from.x < 700);
    for (const bad of [null, {}, { x: 'a', y: 1 }, { x: NaN, y: 0 }]) a.s.emit('move', bad);
    const p = [...t.server.space.rooms[0].people.values()][0];
    Object.assign(p, { x: AREA.right - 30, y: AREA.top + 30 });
    for (let i = 0; i < 4; i++) { await wait(150); a.s.emit('move', { x: 99999, y: -99999, go: true }); }
    await wait(200);
    assert.deepEqual([p.x, p.y], [AREA.right, AREA.top]);
    Object.assign(p, { x: QUIET[0].left + 10, y: QUIET[0].top + 10 });
    assert.ok(isQuiet(p));
    assert.match((await a.s.emitWithAck('say', '안녕')).error, /조용히/);
  } finally { await t.stop(); }
});

test('quiz duel: only a short notice goes to that one person, not while focusing, not too often', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c'));
    const id = '0f8fad5b-d9cb-469f-a165-70867728950e', ask = (m) => a.s.emitWithAck('duel', m);
    let leaked = false;
    c.s.on('duel', () => { leaked = true; });
    const got = once(b.s, 'duel');
    assert.equal((await ask({ to: b.me, id, what: 'ask', question: '몰래' })).ok, true);
    assert.deepEqual(await got, { from: a.me, id, what: 'ask' });
    for (const bad of [null, {}, { to: b.me, id: 'x', what: 'ask' }, { to: a.me, id, what: 'ask' }, { to: b.me, id, what: 'win' }]) assert.equal((await ask(bad)).ok, false);
    assert.match((await ask({ to: 'nobody', id, what: 'ask' })).error, /나갔어요/);
    const seen = once(a.s, 'focus');
    b.s.emit('focus', { topic: 1, minutes: 25 });
    await seen;
    assert.match((await ask({ to: b.me, id, what: 'ask' })).error, /집중/);
    for (let i = 0; i < 3; i++) assert.equal((await ask({ to: c.me, id, what: 'ask' })).ok, true);
    assert.match((await ask({ to: c.me, id, what: 'ask' })).error, /조금 뒤/);
    leaked = false;
    assert.equal((await ask({ to: b.me, id, what: 'end' })).ok, true);
    await wait(100);
    assert.equal(leaked, false);
  } finally { await t.stop(); }
});

test('quiz duel: everyone sees who is fighting only after the asked person accepts, then who won', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c'));
    const id = '1f8fad5b-d9cb-469f-a165-70867728950e', say = (p, m) => p.s.emitWithAck('duel', { id, ...m });
    const seen = [];
    c.s.on('fight', (f) => seen.push(f));
    await say(a, { to: b.me, what: 'yes' });
    await say(a, { to: b.me, what: 'ask' });
    await say(c, { to: a.me, what: 'yes' });
    await say(a, { to: b.me, what: 'yes' });
    await wait(60);
    assert.deepEqual(seen, []);
    await say(b, { to: a.me, what: 'yes' });
    await wait(60);
    assert.deepEqual(seen, [{ a: a.me, b: b.me, on: true }]);
    const late = await t.enter(actor('d'));
    assert.deepEqual(late.fights, [{ a: a.me, b: b.me }]);
    await say(c, { to: a.me, what: 'end' });
    await say(a, { to: b.me, what: 'end' });
    await say(b, { to: a.me, what: 'end' });
    await wait(60);
    assert.deepEqual(seen.slice(1), [{ a: a.me, b: b.me, on: false, win: a.me }]);
    const id3 = '3f8fad5b-d9cb-469f-a165-70867728950e', gave = once(c.s, 'fight', (f) => !f.on);
    await a.s.emitWithAck('duel', { to: b.me, id: id3, what: 'ask' });
    await b.s.emitWithAck('duel', { to: a.me, id: id3, what: 'yes' });
    await a.s.emitWithAck('duel', { to: b.me, id: id3, what: 'end', lost: true });
    assert.equal((await gave).win, b.me);
    const id2 = '2f8fad5b-d9cb-469f-a165-70867728950e';
    await a.s.emitWithAck('duel', { to: c.me, id: id2, what: 'ask' });
    await c.s.emitWithAck('duel', { to: a.me, id: id2, what: 'yes' });
    const off = once(b.s, 'fight', (f) => !f.on);
    c.s.disconnect();
    assert.equal((await off).win, null);
  } finally { await t.stop(); }
});

test('footprint gift: only its number goes to that one person', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c'));
    const id = '4f8fad5b-d9cb-469f-a165-70867728950e', give = (m) => a.s.emitWithAck('gift', m);
    let leaked = false;
    c.s.on('gift', () => { leaked = true; });
    const got = once(b.s, 'gift');
    assert.equal((await give({ to: b.me, id, amount: 999 })).ok, true);
    assert.deepEqual(await got, { from: a.me, name: '학생a', id });
    for (const bad of [null, {}, { to: b.me, id: 1 }, { to: a.me, id }, { to: 'x', id }]) assert.equal((await give(bad)).ok, false);
    for (let i = 0; i < 11; i++) assert.equal((await give({ to: b.me, id })).ok, true);
    assert.match((await give({ to: b.me, id })).error, /조금 뒤/);
    assert.equal(leaked, false);
  } finally { await t.stop(); }
});

test('spirit share (GAME-166h): only its number goes to that one person, sharing the gift rate limit', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c'));
    const id = '9a8b7c6d-1234-4abc-8def-0123456789ab', share = (m) => a.s.emitWithAck('spirit:share', m);
    let leaked = false;
    c.s.on('spirit:share', () => { leaked = true; });
    const got = once(b.s, 'spirit:share');
    assert.equal((await share({ to: b.me, id, element: 'fire' })).ok, true);
    assert.deepEqual(await got, { from: a.me, name: '학생a', id });
    for (const bad of [null, {}, { to: b.me, id: 'not-a-uuid' }, { to: a.me, id }, { to: 'x', id }]) assert.equal((await share(bad)).ok, false);
    for (let i = 0; i < 11; i++) assert.equal((await share({ to: b.me, id })).ok, true);
    assert.match((await share({ to: b.me, id })).error, /조금 뒤/);
    assert.equal(leaked, false);
  } finally { await t.stop(); }
});

test('spirit buffs (GAME-166h): a received blessing shows beside that person for everyone in the room', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b'));
    const seen = once(b.s, 'spirit:buffs');
    a.s.emit('spirit:buffs', [{ e: 'fire', from: '  학생c ', left: 30 * 60_000 }, { e: 'fire', from: 'x', left: 1000 }, { e: 'wood', from: 'y', left: 0 }], 'earth');
    const got = await seen;
    assert.equal(got.pid, a.me);
    assert.equal(got.spirit, 'earth');
    assert.equal(got.buffs.length, 1);
    assert.equal(got.buffs[0].e, 'fire');
    assert.equal(got.buffs[0].from, '학생c');
    assert.ok(got.buffs[0].left > 29 * 60_000 && got.buffs[0].left <= 30 * 60_000);
    // 새로 들어온 사람도 본다
    const c = await t.enter(actor('c'));
    assert.equal(c.people.find((p) => p.pid === a.me).buffs[0].e, 'fire');
    assert.equal(c.people.find((p) => p.pid === a.me).spirit, 'earth');
    a.s.emit('spirit:buffs', [], 'moon');
    const changed = once(b.s, 'spirit:buffs');
    a.s.emit('spirit:buffs', [], 'water');
    assert.equal((await changed).spirit, 'water');
    const cleared = once(b.s, 'spirit:buffs');
    a.s.emit('spirit:buffs', [], null);
    assert.equal((await cleared).spirit, null);
  } finally { await t.stop(); }
  assert.equal(readBuffs([{ e: 'moon', from: 'x', left: 1 }], 0), null);
  assert.equal(readBuffs('x', 0), null);
  assert.deepEqual(readBuffs([{ e: 'water', from: 'x', left: 9e9 }], 0), [{ e: 'water', from: 'x', until: 3_600_000 }]);
});

test('whisper: only the one person hears it, never the room, and focus is respected', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c'));
    const say = (m) => a.s.emitWithAck('whisper', m);
    let leaked = false;
    c.s.on('whisper', () => { leaked = true; }); c.s.on('say', () => { leaked = true; }); b.s.on('say', () => { leaked = true; });
    const got = once(b.s, 'whisper');
    assert.equal((await say({ to: b.me, text: '  비밀이야 ' })).ok, true);
    assert.deepEqual(await got, { from: a.me, name: '학생a', text: '비밀 이야' });
    for (const bad of [null, {}, { to: a.me, text: '나' }, { to: 'x', text: '누구' }, { to: b.me, text: '' }, { to: b.me, text: '가'.repeat(101) }, { to: b.me, text: 3 }]) assert.equal((await say(bad)).ok, false);
    const pb = [...t.server.space.rooms[0].people.values()].find((p) => p.pid === b.me);
    pb.focus = { topic: '코딩', minutes: 25, at: Date.now() };
    assert.match((await say({ to: b.me, text: '집중 중?' })).error, /집중/);
    pb.focus = null;
    await wait(200);
    assert.equal(leaked, false);
  } finally { await t.stop(); }
});

test('telepathy call: teammates in any zone hear it once per 10s, other teams and teamless people never do', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('pa', { team: 'aaaaaaaaaaaaaaaa' })), b = await t.enter(actor('pb', { team: 'aaaaaaaaaaaaaaaa' }));
    const c = await t.enter(actor('pc', { team: 'bbbbbbbbbbbbbbbb' })), d = await t.enter(actor('pd'));
    [...t.server.space.rooms[0].people.values()].find((p) => p.pid === b.me).place = 'office';
    const leaked = [], heard = [];
    for (const p of [a, c, d]) p.s.on('telepathy:call', (m) => leaked.push(m));
    b.s.on('telepathy:call', (m) => heard.push(m));
    a.s.emit('telepathy:call'); a.s.emit('telepathy:call'); d.s.emit('telepathy:call');
    await wait(300);
    assert.deepEqual(heard, [{ pid: a.me, name: '학생pa' }]);
    assert.deepEqual(leaked, []);
  } finally { await t.stop(); }
});

test('team chat: only my team hears it, other teams and people without a team never get it', async () => {
  const t = await start();
  try {
    const mine = 'aaaaaaaaaaaaaaaa', other = 'bbbbbbbbbbbbbbbb';
    const a = await t.enter(actor('ta', { team: mine })), b = await t.enter(actor('tb', { team: mine }));
    const c = await t.enter(actor('tc', { team: other })), d = await t.enter(actor('td'));
    const leaked = [];
    for (const p of [c, d]) { p.s.on('say:team', (m) => leaked.push(m)); p.s.on('say', (m) => leaked.push(m)); }
    const got = once(b.s, 'say:team'), echo = once(a.s, 'say:team');
    assert.equal((await a.s.emitWithAck('say:team', '  우리 팀만 봐요 ')).ok, true);
    assert.deepEqual(await got, { pid: a.me, name: '학생ta', text: '우리 팀만 봐요', place: 'village' });
    assert.equal((await echo).text, '우리 팀만 봐요', 'the sender sees their own line');
    // 팀이 없으면 보낼 수 없다(이유를 알려 준다). 이상한 글도 거절
    assert.match((await d.s.emitWithAck('say:team', '나도')).error, /팀이 없/);
    for (const bad of ['', '   ', 'x'.repeat(101), 3, null, { text: '객체' }]) assert.equal((await a.s.emitWithAck('say:team', bad)).ok, false);
    // 집중 중에는 안 된다
    const pa = [...t.server.space.rooms[0].people.values()].find((p) => p.pid === a.me);
    pa.focus = { topic: '코딩', minutes: 25, at: Date.now() };
    assert.match((await a.s.emitWithAck('say:team', '집중 중')).error, /집중/);
    pa.focus = null;
    await wait(300);
    assert.deepEqual(leaked, [], 'another team and a teamless person hear nothing');
  } finally { await t.stop(); }
});

test('team chat: the teacher hears every team with its name, other-team students still hear nothing (CLS-105b)', async () => {
  const t = await start();
  try {
    const one = 'cccccccccccccccc', two = 'dddddddddddddddd';
    const a = await t.enter(actor('ua', { team: one, tname: '1팀' })), b = await t.enter(actor('ub', { team: two, tname: '2팀' }));
    const c = await t.enter(actor('uc', { team: two, tname: '2팀' }));
    const teacher = await t.enter(actor('teacher', { admin: true }));
    const aHeard = [];
    a.s.on('say:team', (m) => aHeard.push(m));
    const toTeacher = once(teacher.s, 'say:team'), toMate = once(c.s, 'say:team');
    assert.equal((await b.s.emitWithAck('say:team', '2팀 회의')).ok, true);
    assert.deepEqual(await toTeacher, { pid: b.me, name: '학생ub', text: '2팀 회의', place: 'village', team: '2팀' });
    assert.deepEqual(await toMate, { pid: b.me, name: '학생ub', text: '2팀 회의', place: 'village' }, 'teammates get no team label');
    const fromOne = once(teacher.s, 'say:team');
    assert.equal((await a.s.emitWithAck('say:team', '1팀도')).ok, true);
    assert.equal((await fromOne).team, '1팀');
    await wait(300);
    assert.deepEqual(aHeard.map((m) => m.text), ['1팀도'], 'team 1 never hears team 2');
    // 팀 이름은 서명된 입장권 값만. 이상한 값은 입장 거절
    assert.throws(() => verifySpaceTicket(sign(actor('x', { team: one, tname: '가'.repeat(31) })), secret));
    assert.throws(() => verifySpaceTicket(sign(actor('x', { team: one, tname: 'a\nb' })), secret));
  } finally { await t.stop(); }
});

test('team chat: a course operator hears teams of their own course students only, never another course (CLS-105c)', async () => {
  const t = await start();
  try {
    const C = '1111111111111111', C2 = '2222222222222222';
    const a = await t.enter(actor('ua', { team: 'cccccccccccccccc', tname: '1팀', crs: [C] }));
    const b = await t.enter(actor('ub', { team: 'dddddddddddddddd', tname: '2팀', crs: [C2] }));
    const op = await t.enter(actor('op', { ops: [C] })), otherOp = await t.enter(actor('op2', { ops: [C2] }));
    const stuOfC = await t.enter(actor('uc', { team: 'eeeeeeeeeeeeeeee', tname: '3팀', crs: [C] }));
    const opHeard = [], otherOpHeard = [], peerHeard = [];
    op.s.on('say:team', (m) => opHeard.push(m));
    otherOp.s.on('say:team', (m) => otherOpHeard.push(m));
    stuOfC.s.on('say:team', (m) => peerHeard.push(m));
    assert.equal((await a.s.emitWithAck('say:team', 'C반 1팀')).ok, true);
    assert.equal((await b.s.emitWithAck('say:team', 'C2반 2팀')).ok, true);
    await wait(300);
    assert.deepEqual(opHeard.map((m) => [m.text, m.team]), [['C반 1팀', '1팀']], 'the operator of C hears C students with the team name');
    assert.deepEqual(otherOpHeard.map((m) => [m.text, m.team]), [['C2반 2팀', '2팀']], 'the operator of C2 never hears C students');
    assert.deepEqual(peerHeard, [], 'a student of the same course in another team hears nothing (crs is not ops)');
    // 과정 표시는 서명된 입장권 값만. 모양이 틀리면 입장 거절
    assert.throws(() => verifySpaceTicket(sign(actor('x', { ops: ['zz'] })), secret));
    assert.throws(() => verifySpaceTicket(sign(actor('x', { crs: 'aaaaaaaaaaaaaaaa' })), secret));
    assert.throws(() => verifySpaceTicket(sign(actor('x', { ops: Array(31).fill(C) })), secret));
  } finally { await t.stop(); }
});

test('little AI countdown: arriving people learn how long until the next one', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a'));
    assert.ok(a.bot === null && a.botIn > 0 && a.botIn <= 4 * 3600 * 1000 + 30 * 60 * 1000, String(a.botIn));
  } finally { await t.stop(); }
});

test('little AI: the code chain only opens forward and the time is fixed', () => {
  const k = 37;
  let h = Buffer.from(chainCode(secret, k), 'hex');
  for (let i = 0; i < k; i++) h = hash('sha256').update(h).digest();
  assert.equal(h.toString('hex'), chainEnd(secret));
  assert.notEqual(chainCode(secret, k), chainCode(secret, k + 1));
  for (let i = 1; i < 60; i++) { const t = appearAt(secret, i); assert.equal(slotOf(t), i); assert.ok(t - BASE - i * SLOT < 29 * 60000); }
});

test('little AI: wanders, runs from people, stays out of quiet places and off the edge', () => {
  const b = { x: 2100, y: 1500, left: false, speed: 130, dir: 0 }, p = { x: 2100, y: 1500 };
  for (let i = 0; i < 6000; i++) {
    const was = { x: b.x, y: b.y };
    if (i % 40 === 0) Object.assign(p, { x: b.x + Math.random() * 300 - 150, y: b.y + Math.random() * 300 - 150 });
    drift(b, [p], 0.1, AREA, QUIET);
    assert.ok(!isQuiet(b) && b.x > AREA.left && b.x < AREA.right && b.y > AREA.top && b.y < AREA.bottom, JSON.stringify(b));
    assert.ok(Math.hypot(b.x - was.x, b.y - was.y) <= 45);
  }
});

test('little AI: appears to everyone, first one close catches it once a day and alone gets the code', async () => {
  let t0 = appearAt(secret, 7) + 1000;
  const t = await start({ now: () => t0 });
  try {
    const exp = { exp: Date.now() + 60000 + (t0 - Date.now()) };
    const enter = (n) => t.enter(actor(n, { exp: Math.max(exp.exp, Date.now() + 60000) }));
    const a = await enter('a'), b = await enter('b');
    const seen = once(b.s, 'bot', (x) => x.x);
    const pos = await seen;
    const ask = (s) => s.emitWithAck('catch');
    const me = [...t.server.space.rooms[0].people.values()].find((p) => p.pid === a.me);
    Object.assign(me, { x: 100, y: 2700 });
    assert.match((await ask(a.s)).error, /가까이/);
    const gone = once(b.s, 'bot', (x) => x.gone);
    let r;
    for (let i = 0; i < 40; i++) {
      const p = await once(a.s, 'bot');
      if (p.gone) break;
      Object.assign(me, { x: p.x, y: p.y });
      r = await ask(a.s);
      if (r.ok) break;
    }
    assert.equal(r.ok, true);
    assert.equal(r.code, chainCode(secret, 7));
    assert.ok(pos);
    const g = await gone; assert.deepEqual({ ...g, next: undefined }, { gone: true, by: a.me, name: '학생a', next: undefined });
    // 다음 꼬마 AI까지 남은 시간도 함께 온다(4시간 안)
    assert.ok(g.next > 0 && g.next <= 4 * 3600 * 1000 + 30 * 60 * 1000, String(g.next));
    assert.match((await ask(b.s)).error, /돌아갔어요/);
    await wait(300);
    const c = await enter('c');
    assert.equal(c.bot, null);
    t0 = appearAt(secret, 8) + 1000;
    // 하루 한 번 제한이 없다(2026-12-02 사용자 요청): 같은 사람이 다음 꼬마 AI도 잡는다
    let again = { ok: false };
    for (let i = 0; i < 40 && !again.ok; i++) { const p = await once(a.s, 'bot'); if (p.gone) break; Object.assign(me, { x: p.x, y: p.y }); again = await ask(a.s); }
    assert.equal(again.code, chainCode(secret, 8));
    // 아무도 못 잡아도 사라지지 않는다(2026-12-02 사용자 요청). 한참 뒤에 들어온 사람에게도 보인다
    t0 = appearAt(secret, 9) + 1000;
    await once(a.s, 'bot', (x) => x.start);
    let left = false;
    a.s.on('bot', (x) => { if (x.gone) left = true; });
    t0 = appearAt(secret, 9) + STAY + 3 * 3600 * 1000;
    await wait(400);
    assert.equal(left, false);
    const d = await enter('d');
    assert.ok(d.bot);
  } finally { await t.stop(); }
});

test('screen: checked songs queue in front of the board, half of the listeners skip, admin removes for good', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c')), boss = await t.enter(actor('boss', { admin: true }));
    const video = (who, v, more = {}, key = secret) => { const d = Buffer.from(JSON.stringify({ id: actor(who).id, v, title: `곡 ${v}`, exp: Date.now() + 60000, ...more })).toString('base64url'); return `${d}.${createHmac('sha256', key).update(`video:${d}`).digest('base64url')}`; };
    const add = (p, ticket) => p.s.emitWithAck('screen:add', ticket);
    const put = (p) => Object.assign([...t.server.space.rooms[0].people.values()].find((x) => x.pid === p.me), { x: 3400, y: 2300 });
    assert.match((await add(a, video('a', 'aaaaaaaaaaa'))).error, /전광판 앞/);
    [a, b, c, boss].forEach(put);
    for (const bad of [null, 'x', video('b', 'aaaaaaaaaaa'), video('a', 'short'), video('a', 'aaaaaaaaaaa', { exp: 1 }), video('a', 'aaaaaaaaaaa', {}, 'y'.repeat(40)), sign(actor('a'))]) assert.equal((await add(a, bad)).ok, false);
    const on = once(c.s, 'screen', (v) => v.now?.v === 'aaaaaaaaaaa');
    assert.equal((await add(a, video('a', 'aaaaaaaaaaa'))).ok, true);
    const v = await on;
    assert.deepEqual([v.now.title, v.now.by, v.queue.length], ['곡 aaaaaaaaaaa', '학생a', 1]);
    assert.equal(JSON.stringify(v).includes(actor('a').id), false);
    assert.match((await add(a, video('a', 'bbbbbbbbbbb'))).error, /조금 뒤/);
    assert.equal((await add(b, video('b', 'bbbbbbbbbbb'))).ok, true);
    assert.match((await add(c, video('c', 'bbbbbbbbbbb'))).error, /이미/);
    assert.equal((await add(c, video('c', 'ccccccccccc'))).ok, true);
    assert.match((await b.s.emitWithAck('screen:skip')).error, /켠 사람/);
    [a, b, c, boss].forEach((p) => p.s.emit('screen:watch', true));
    await wait(50);
    const at = () => t.server.space.rooms[0].screen.view();
    assert.equal((await b.s.emitWithAck('screen:skip')).ok, true);
    assert.equal(at().now.v, 'aaaaaaaaaaa');
    // 아직 안 튼 신청곡은 가장 최근 것부터
    const moved = once(a.s, 'screen', (x) => x.now?.v === 'ccccccccccc');
    await c.s.emitWithAck('screen:skip');
    const now = await moved;
    assert.deepEqual(now.queue.map((q) => q.on), [false, false, true]);
    assert.equal((await c.s.emitWithAck('screen:skip')).ok, true);
    assert.equal(at().now.v, 'bbbbbbbbbbb');
    // 끝까지 가면 처음으로 돌아간다
    assert.equal((await a.s.emitWithAck('screen:pass')).ok, false);
    assert.equal((await boss.s.emitWithAck('screen:pass')).ok, true);
    assert.equal(at().now.v, 'ccccccccccc');
    assert.equal((await boss.s.emitWithAck('screen:pass')).ok, true);
    assert.equal(at().now.v, 'aaaaaaaaaaa');
    assert.equal((await a.s.emitWithAck('screen:remove', now.queue[2].n)).ok, false);
    assert.equal((await boss.s.emitWithAck('screen:remove', now.queue[2].n)).ok, true);
    assert.match((await add(boss, video('boss', 'ccccccccccc'))).error, /내린 영상/);
    // 지금 곡을 내리면 다음 곡으로, 목록에서도 빠진다
    assert.equal((await boss.s.emitWithAck('screen:skip')).ok, true);
    assert.deepEqual([at().now.v, at().queue.length], ['bbbbbbbbbbb', 1]);
    b.s.emit('screen:end', at().now.n);
    await wait(50);
    assert.equal(at().now.v, 'bbbbbbbbbbb');
    assert.equal((await b.s.emitWithAck('screen:remove', at().queue[0].n)).ok, true);
    const after = at().now;
    assert.ok(new Date(Date.now() + 9 * 3600000).getUTCMonth() === 11 ? after.by === null : after === null);
  } finally { await t.stop(); }
});

test('screen: previous song goes back in the list, listeners vote, a listener who comes back can vote again', () => {
  let t = 0; const sent = [];
  const sc = createScreen({ now: () => t, december: () => false, send: (v) => sent.push(v) });
  const v = (x) => ({ v: x.repeat(11), title: x });
  sc.add('a', '학생a', v('a')); t += 20000; sc.add('b', '학생b', v('b')); t += 20000; sc.add('c', '학생c', v('c'));
  const cur = () => sc.view().now.title;
  assert.equal(cur(), 'a');
  // 신청한 사람·관리자는 바로. 맨 앞에서는 맨 뒤로
  assert.equal(sc.back('a', false), null); assert.equal(cur(), 'c');
  assert.equal(sc.back('x', true), null); assert.equal(cur(), 'b');
  assert.equal(sc.back('x', true), null); assert.equal(cur(), 'a');
  assert.equal(sc.back('x', true), null); assert.equal(cur(), 'c');
  // 노래를 안 켠 사람은 못 누른다
  assert.match(sc.back('d', false), /켠 사람/);
  ['a', 'b', 'd', 'e'].forEach((p) => sc.watch(p, true));
  assert.equal(sc.back('d', false), null); assert.deepEqual([cur(), sc.view().backs, sc.view().need], ['c', 1, 2]);
  assert.equal(sc.back('e', false), null); assert.deepEqual([cur(), sc.view().backs], ['b', 0]);
  // 서버가 잊어도(다시 붙음) 다시 켰다고 알리면 다음 곡 투표가 된다
  sc.leave('d'); assert.match(sc.skip('d', false), /켠 사람/);
  sc.watch('d', true); assert.equal(sc.skip('d', false), null);
});

test('notice: only an admin, to everyone, cleaned', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), boss = await t.enter(actor('boss', { admin: true, name: '강사' }));
    assert.equal((await a.s.emitWithAck('notice', '가짜')).ok, false);
    for (const bad of ['', '  ', 'x'.repeat(101), 3, null]) assert.equal((await boss.s.emitWithAck('notice', bad)).ok, false);
    const got = once(a.s, 'notice');
    assert.equal((await boss.s.emitWithAck('notice', ' 3시에\n특강! ')).ok, true);
    assert.deepEqual(await got, { text: '3시에 특강!', name: '강사' });
  } finally { await t.stop(); }
});

test('little AI: an admin can call it, once in ten minutes, and the catcher gets that call\'s code', async () => {
  const t0 = appearAt(secret, 9) + STAY + 60000;
  let clock = t0;
  const t = await start({ now: () => clock });
  try {
    const exp = Math.max(Date.now(), t0) + 3600000, a = await t.enter(actor('a', { exp })), boss = await t.enter(actor('boss', { admin: true, exp }));
    assert.equal((await a.s.emitWithAck('bot:call')).ok, false);
    const seen = once(a.s, 'bot', (x) => x.start);
    assert.equal((await boss.s.emitWithAck('bot:call')).ok, true);
    await seen;
    assert.match((await boss.s.emitWithAck('bot:call')).error, /이미/);
    const me = [...t.server.space.rooms[0].people.values()].find((p) => p.pid === a.me);
    let r = { ok: false };
    for (let i = 0; i < 40 && !r.ok; i++) { const p = await once(a.s, 'bot'); Object.assign(me, { x: p.x, y: p.y }); r = await a.s.emitWithAck('catch'); }
    assert.equal(r.code, callCode(secret, callOf(t0)));
    // 바로 다시 불러도 새 번호
    assert.equal((await boss.s.emitWithAck('bot:call')).ok, true);
    let h = Buffer.from(callCode(secret, callOf(t0) + 1), 'hex');
    h = hash('sha256').update(h).digest();
    assert.equal(h.toString('hex'), r.code);
  } finally { await t.stop(); }
});

test('screen list: ten songs loop forever, the oldest played one makes room, and it survives a restart', () => {
  let t = 0, saved = null;
  const make = () => createScreen({ now: () => t, send: () => {}, december: () => false, save: (v) => { saved = JSON.parse(JSON.stringify(v)); } });
  const s1 = make(), id = (n) => `song${String(n).padStart(7, '0')}`;
  for (let i = 0; i < 10; i++) { t += 20000; assert.equal(s1.add(`u${i % 4}`, `이름${i % 4}`, { v: id(i), title: `곡${i}` }), null, String(i)); }
  assert.equal(s1.view().queue.length, 10);
  assert.equal(s1.view().now.v, id(0));
  t += 20000;
  assert.match(s1.add('u0', '이름0', { v: id(50), title: '곡' }), /3곡/);
  const order = [];
  for (let i = 0; i < 21; i++) { order.push(s1.view().now.v); s1.pass(true); }
  // 처음 곡 다음은 가장 최근 신청곡부터 거꾸로, 그다음은 목록 순서대로 돈다
  assert.deepEqual(order.slice(0, 10), [id(0), ...Array.from({ length: 9 }, (_, i) => id(9 - i))]);
  assert.deepEqual(order.slice(10, 21), [2, 3, 4, 5, 6, 7, 8, 9, 0, 1, 2].map(id));
  t += 20000;
  assert.equal(s1.view().now.v, id(3));
  assert.equal(s1.add('u9', '새사람', { v: id(99), title: '새 곡' }), null);
  assert.equal(s1.view().queue.length, 10);
  assert.equal(s1.view().queue.some((q) => q.title === '곡0'), false);
  s1.pass(true);
  assert.equal(s1.view().now.v, id(99), '새 신청곡이 다음 차례');
  const s2 = make();
  s2.restore(saved);
  assert.deepEqual(s2.view().queue.map((q) => q.title), s1.view().queue.map((q) => q.title));
  assert.ok(s2.view().now.by);
  // 한 곡뿐이면 10분이 지나도 다시 틀지 않고, 여러 곡이면 넘어간다
  const before = s2.view().now.v;
  t += 11 * 60000; s2.tick();
  assert.notEqual(s2.view().now.v, before);
  s2.restore({ list: [{ v: 'bad' }, null, { v: id(3), title: 3 }], banned: ['x'] });
  assert.equal(s2.view().queue.length, 10);
});

test('sitting without focusing: everyone sees it, talking is fine, walking stands up', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b'));
    const down = once(b.s, 'sit');
    a.s.emit('sit', true);
    assert.deepEqual(await down, { pid: a.me, sit: true });
    assert.equal((await a.s.emitWithAck('say', '앉아서 수다')).ok, true);
    const c = await t.enter(actor('c'));
    assert.equal(c.people.find((p) => p.pid === a.me).sit, true);
    const p = [...t.server.space.rooms[0].people.values()].find((x) => x.pid === a.me), up = once(b.s, 'sit');
    a.s.emit('move', { x: p.x + 3, y: p.y, go: true, left: false });
    assert.deepEqual(await up, { pid: a.me, sit: false });
  } finally { await t.stop(); }
});

test('춤(GAME-161): 7번으로 추면 모두에게 보이고, 새로 온 사람도 보며, 걷거나 앉으면 멈춘다', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b'));
    let on = once(b.s, 'dance');
    a.s.emit('dance', true);
    assert.deepEqual(await on, { pid: a.me, dance: true });
    const c = await t.enter(actor('c'));
    assert.equal(c.people.find((p) => p.pid === a.me).dance, true);
    const p = [...t.server.space.rooms[0].people.values()].find((x) => x.pid === a.me);
    let off = once(b.s, 'dance');
    a.s.emit('move', { x: p.x + 3, y: p.y, go: true, left: false });
    assert.deepEqual(await off, { pid: a.me, dance: false });
    a.s.emit('move', { x: p.x + 3, y: p.y, go: false, left: false });
    await wait(350);
    on = once(b.s, 'dance');
    a.s.emit('dance', true);
    await on;
    await wait(350);
    off = once(b.s, 'dance');
    a.s.emit('sit', true);
    assert.deepEqual(await off, { pid: a.me, dance: false });
  } finally { await t.stop(); }
});

test('talking is limited and checked', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a'));
    for (const bad of ['', '   ', '​', 'x'.repeat(101), 3, null]) assert.equal((await a.s.emitWithAck('say', bad)).ok, false);
    const r = [];
    for (let i = 0; i < 7; i++) r.push((await a.s.emitWithAck('say', `말 ${i}`)).ok);
    assert.equal(r.filter(Boolean).length, 5);
  } finally { await t.stop(); }
});

test('one place per account, only an admin can remove someone', async () => {
  const t = await start();
  try {
    const a1 = await t.enter(actor('a')), bye = once(a1.s, 'bye');
    const a2 = await t.enter(actor('a'));
    await bye;
    assert.equal(a2.people.length, 1);
    const b = await t.enter(actor('b'));
    assert.equal((await b.s.emitWithAck('kick', a2.me)).ok, false);
    const boss = await t.enter(actor('boss', { admin: true })), gone = once(b.s, 'bye');
    assert.equal((await boss.s.emitWithAck('kick', b.me)).ok, true);
    await gone;
    assert.match(await refuse(t.open(sign(actor('b')))), /잠시/);
  } finally { await t.stop(); }
});

test('title: a ticket title key reaches everyone, a bad key is refused (GAME-213)', async () => {
  assert.equal(verifySpaceTicket(sign(actor(1, { title: 'founder' })), secret).title, 'founder');
  for (const bad of ['Founder', '태초', 'a'.repeat(17), 3, '']) assert.throws(() => verifySpaceTicket(sign(actor(1, { title: bad })), secret));
  // 집 등급(GAME-211 이름표 집 표시): 1~5만
  assert.equal(verifySpaceTicket(sign(actor(1, { home: 3 })), secret).home, 3);
  assert.equal(verifySpaceTicket(sign(actor(1)), secret).home, undefined);
  for (const bad of [0, 6, 2.5, '3', null]) assert.throws(() => verifySpaceTicket(sign(actor(1, { home: bad })), secret));
  const t = await start();
  try {
    const a = await t.enter(actor('founder', { admin: true, title: 'founder' })), b = await t.enter(actor('plain'));
    assert.equal(b.people.find((p) => p.pid === a.me).title, 'founder');
    assert.equal('title' in b.people.find((p) => p.pid === b.me), false);
    // 갈아 끼우기: 새 입장권의 칭호가 모두에게 바로 보이고, 떼면 사라진다(GAME-213)
    let seen = once(b.s, 'profile');
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('founder', { admin: true, title: 'quiz100', exp: Date.now() + 90000 }))), { ok: true });
    assert.equal((await seen).title, 'quiz100');
    seen = once(b.s, 'profile');
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('founder', { admin: true, exp: Date.now() + 120000 }))), { ok: true });
    assert.equal('title' in (await seen), false);
    // 집 등급도 같은 길로: 새 입장권의 등급이 모두에게 보이고, 들어올 때 목록에도 실린다(GAME-211)
    seen = once(b.s, 'profile');
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('founder', { admin: true, home: 5, exp: Date.now() + 150000 }))), { ok: true });
    assert.equal((await seen).home, 5);
    const c = await t.enter(actor('late', { home: 2 }));
    assert.equal(c.people.find((p) => p.pid === a.me).home, 5);
    assert.equal(c.people.find((p) => p.pid === c.me).home, 2);
    assert.equal('home' in c.people.find((p) => p.pid === b.me), false);
  } finally { await t.stop(); }
});

test('other sites and bad tickets cannot enter', async () => {
  const t = await start();
  try { for (const s of [t.open(sign(actor('a')), 'https://evil.example'), t.open('nope')]) await refuse(s); } finally { await t.stop(); }
});

test('a full village opens the next one, and people only see their own village', async () => {
  const t = await start({ rooms: 2, roomSize: 2 });
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b')), c = await t.enter(actor('c')), d = await t.enter(actor('d'));
    assert.deepEqual([a.room, b.room, c.room, d.room], [1, 1, 2, 2]);
    assert.equal(c.people.length, 1);
    assert.match(await refuse(t.open(sign(actor('e')))), /가득/);
    let leak = false;
    c.s.on('say', () => { leak = true; });
    await a.s.emitWithAck('say', '1번 마을');
    await wait(200);
    assert.equal(leak, false);
  } finally { await t.stop(); }
});

test(`full village: ${ROOM_SIZE} people all walking and talking, one more is refused`, async () => {
  const t = await start();
  try {
    const all = await Promise.all(Array.from({ length: ROOM_SIZE }, (_, i) => t.enter(actor(`p${i}`))));
    assert.match(await refuse(t.open(sign(actor('extra')))), /가득/);
    let batches = 0, said = 0, worst = 0, sent = 0;
    all[0].s.on('moves', () => batches++);
    all[0].s.on('say', () => { said++; worst = Math.max(worst, Date.now() - sent); });
    const cpu = process.cpuUsage(), from = Date.now();
    for (let i = 0; i < 30; i++) {
      all.forEach((p, k) => p.s.emit('move', { x: 1700 + k * 8 + i * 10, y: 1500 + (k % 9) * 20, go: true, left: false }));
      if (i % 10 === 0) { sent = Date.now(); all.forEach((p) => p.s.emit('say', `안녕 ${i}`, () => {})); }
      await wait(100);
    }
    await wait(500);
    const used = process.cpuUsage(cpu);
    console.log(`${ROOM_SIZE}명 3초: 묶음 ${batches}, 말 ${said}, 가장 늦은 말 ${worst}ms, CPU ${Math.round((used.user + used.system) / 1000 / (Date.now() - from) * 100)}% (시험 클라이언트 포함)`);
    assert.equal(said, ROOM_SIZE * 3);
    assert.ok(batches >= 20 && worst < 1500);
  } finally { await t.stop(); }
});

test('change look inside: only my own, newest ticket; everyone sees it and place stays', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a')), b = await t.enter(actor('b'));
    const seen = once(b.s, 'profile');
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('a', { name: '새이름', char: 5, costume: 'xmas2026', pet: 'mars3', exp: Date.now() + 90000 }))), { ok: true });
    // 데리고 다니는 아기 드래곤(GAME-82)도 모두에게 보인다
    assert.deepEqual(await seen, { pid: a.me, name: '새이름', char: 5, costume: 'xmas2026', pet: 'mars3' });
    // 남의 입장권, 예전 입장권, 엉뚱한 값은 안 된다
    for (const bad of [sign(actor('b', { exp: Date.now() + 99000 })), sign(actor('a', { exp: Date.now() + 60000 })), sign(actor('a', { exp: Date.now() + 99000 }), 'x'.repeat(40)), null, { name: 'x' }]) {
      assert.equal((await a.s.emitWithAck('profile', bad)).ok, false);
    }
    const c = await t.enter(actor('c'));
    const p = c.people.find((x) => x.pid === a.me), old = a.people.find((x) => x.pid === a.me);
    assert.deepEqual([p.name, p.char, p.costume, p.x, p.y], ['새이름', 5, 'xmas2026', old.x, old.y]);
    // 1분에 10번까지
    const tries = [];
    for (let i = 0; i < 11; i++) tries.push((await a.s.emitWithAck('profile', sign(actor('a', { exp: Date.now() + 99000 + i * 1000 })))).ok);
    assert.equal(tries.filter(Boolean).length, 9);
  } finally { await t.stop(); }
});

test('little AI: a bot nobody caught survives a server restart and still gives its own code', async () => {
  const t0 = appearAt(secret, 11) + STAY + 2 * 3600 * 1000, saved = [];
  const store = { async recall(k) { return k === 'bot' ? { kind: 'slot', n: 10 } : null; }, async remember(k, v) { if (k === 'bot') saved.push(v); } };
  const t = await start({ now: () => t0, store });
  try {
    const a = await t.enter(actor('a', { exp: Math.max(Date.now(), t0) + 3600000 }));
    const me = [...t.server.space.rooms[0].people.values()].find((p) => p.pid === a.me);
    let r = { ok: false };
    for (let i = 0; i < 40 && !r.ok; i++) { const p = await once(a.s, 'bot'); if (p.gone) break; Object.assign(me, { x: p.x, y: p.y }); r = await a.s.emitWithAck('catch'); }
    assert.equal(r.code, chainCode(secret, 10));
    assert.equal(saved.at(-1).kind, undefined); // 잡혔으니 나와 있는 것은 없고, 이번 판은 끝났다고만 남는다
  } finally { await t.stop(); }
});

test('little AI: once caught, a server restart in the same slot does not bring it back', async () => {
  const k = 12, t0 = appearAt(secret, k) + 60 * 1000; // 그 판이 나올 수 있는 시간 안
  const store = { async recall(key) { return key === 'bot' ? { slot: k, done: true } : null; }, async remember() {} };
  const t = await start({ now: () => t0, store });
  try {
    const a = await t.enter(actor('a', { exp: Math.max(Date.now(), t0) + 3600000 }));
    const got = await Promise.race([once(a.s, 'bot').then(() => 'bot'), wait(800).then(() => 'none')]);
    assert.equal(got, 'none');
  } finally { await t.stop(); }
});

// 걸어서(빠르기 제한 안에서) 그 자리까지 간다
async function walkTo(s, from, to) {
  let x = from.x, y = from.y;
  for (let i = 0; i < 80 && Math.hypot(to.x - x, to.y - y) > 2; i++) {
    const d = Math.hypot(to.x - x, to.y - y), k = Math.min(1, 90 / d);
    x += (to.x - x) * k; y += (to.y - y) * k;
    s.emit('move', { x, y, go: true, left: false });
    await wait(150);
  }
  s.emit('move', { x, y, go: false, left: false });
  await wait(150);
}

test('office: only from its door, people see who went where, talk stays in each place, village things stay in the village', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('oa', { spaces: ['office'] })), b = await t.enter(actor('ob'));
    assert.equal(a.people.find((p) => p.pid === a.me).place, 'village');
    assert.equal((await a.s.emitWithAck('enter', 'office')).ok, false, 'far from the door');
    assert.equal((await a.s.emitWithAck('enter', 'moon')).ok, false);
    await walkTo(a.s, a.people.find((p) => p.pid === a.me), OFFICE_DOOR);
    // 오피스 컬렉션이 안 열린 사람은 문 앞에서도 못 들어간다
    await walkTo(b.s, b.people.find((p) => p.pid === b.me), OFFICE_DOOR);
    const no = await b.s.emitWithAck('enter', 'office');
    assert.equal(no.ok, false);
    assert.match(no.error, /아직 오피스 존에 갈 수 없어요/);
    const went = once(b.s, 'where', (w) => w.pid === a.me);
    assert.equal((await a.s.emitWithAck('enter', 'office')).ok, true);
    const w = await went;
    assert.equal(w.place, 'office');
    assert.ok(Math.hypot(w.x - OFFICE_START.x, w.y - OFFICE_START.y) < 60);
    assert.equal((await a.s.emitWithAck('enter', 'office')).ok, false, 'already inside');
    // 오피스 말은 마을 사람에게 가지 않는다(오피스 안 같은 구역에만 간다)
    const leak = [];
    b.s.on('say', (m) => leak.push(m));
    const mine = once(a.s, 'say');
    assert.equal((await a.s.emitWithAck('say', '출근했어요')).ok, true);
    assert.deepEqual(await mine, { pid: a.me, text: '출근했어요', place: 'office', zone: 'hall' });
    await wait(300);
    assert.deepEqual(leak, []);
    // 오피스 안에서는 오피스 크기 밖으로 못 나간다
    for (let i = 0; i < 4; i++) { await wait(150); a.s.emit('move', { x: 99999, y: 99999, go: true }); }
    await wait(250);
    const there = (await (async () => { const c = await t.enter(actor('oc')); return c.people.find((p) => p.pid === a.me); })());
    assert.equal(there.place, 'office');
    assert.ok(there.x <= OFFICE_AREA.right && there.y <= OFFICE_AREA.bottom);
    // 오피스에서는 전광판 신청·꼬마 AI 잡기가 안 된다
    assert.equal((await a.s.emitWithAck('catch')).ok, false);
    // 입구 앞에서만 마을로 나간다
    await walkTo(a.s, there, OFFICE_START);
    assert.equal((await a.s.emitWithAck('enter', 'village')).ok, false, 'far from the exit');
    await walkTo(a.s, OFFICE_START, OFFICE_EXIT);
    const back = once(b.s, 'where', (v) => v.pid === a.me);
    assert.equal((await a.s.emitWithAck('enter', 'village')).ok, true);
    const v = await back;
    assert.equal(v.place, 'village');
    assert.ok(v.x >= AREA.left && v.y >= AREA.top && Math.hypot(v.x - OFFICE_DOOR.x, v.y - OFFICE_DOOR.y) > 80, 'stands outside, not on the door again');
  } finally { await t.stop(); }
});

test('office zones: talk in a team zone or the hall reaches the whole office, never the village', async () => {
  const t = await start();
  try {
    const go = async (n, spot) => {
      const p = await t.enter(actor(n, { spaces: ['office'] }));
      await walkTo(p.s, p.people.find((q) => q.pid === p.me), OFFICE_DOOR);
      assert.equal((await p.s.emitWithAck('enter', 'office')).ok, true);
      await walkTo(p.s, OFFICE_START, spot);
      // 서버 걸음이 따라오게 같은 자리를 몇 번 더 보낸다
      for (let i = 0; i < 8; i++) { p.s.emit('move', { ...spot, go: false, left: false }); await wait(200); }
      return p;
    };
    const c = await go('zc', { x: 1000, y: 1400 }), d = await go('zd', { x: 1300, y: 1400 }), e = await go('ze', { x: 1000, y: 1900 });
    const out = await t.enter(actor('zf'));
    const missed = [];
    out.s.on('say', (m) => missed.push(m));
    // 팀 구역 안에서 한 말도 이제 오피스 전체(다른 팀 구역 사람 포함)에 간다. 팀끼리 할 말은 드롭다운 「팀」(say:team)으로(CLS-105)
    const heard = [once(d.s, 'say'), once(e.s, 'say')];
    assert.equal((await c.s.emitWithAck('say', '1팀 회의해요')).ok, true);
    for (const h of heard) assert.deepEqual(await h, { pid: c.me, text: '1팀 회의해요', place: 'office', zone: 'hall' });
    await wait(400);
    assert.deepEqual(missed, [], 'the village hears nothing');
    // 복도에서 한 말은 오피스 전체(팀 구역 안 사람 포함)에 들린다. 마을에는 가지 않는다(2026-12-03 사용자)
    const villageHeard = [];
    out.s.on('say', (m) => villageHeard.push(m));
    await walkTo(c.s, { x: 1000, y: 1400 }, OFFICE_START);
    for (let i = 0; i < 8; i++) { c.s.emit('move', { ...OFFICE_START, go: false, left: false }); await wait(200); }
    const inTeam = once(d.s, 'say'), inOther = once(e.s, 'say');
    assert.equal((await c.s.emitWithAck('say', '복도에서 인사해요')).ok, true);
    assert.equal((await inTeam).zone, 'hall');
    assert.equal((await inOther).text, '복도에서 인사해요');
    await wait(400);
    assert.deepEqual(villageHeard.filter((m) => m.text === '복도에서 인사해요'), [], 'the village hears nothing');
    // 라운지에서 한 말도 오피스 전체에 간다. 회의실만 그 안에서만 들린다(2026-12-24 사용자 「라운지도 그냥 전체 채팅으로」)
    const { zoneOf } = await import('./space.mjs');
    assert.equal(zoneOf({ place: 'office', x: 4700, y: 2500 }), 'lounge');
    await walkTo(c.s, OFFICE_START, { x: 4700, y: 2500 });
    for (let i = 0; i < 8; i++) { c.s.emit('move', { x: 4700, y: 2500, go: false, left: false }); await wait(200); }
    const loungeHeard = [once(d.s, 'say'), once(e.s, 'say')];
    assert.equal((await c.s.emitWithAck('say', '라운지에서 커피')).ok, true);
    for (const h of loungeHeard) assert.equal((await h).zone, 'hall');
    await walkTo(c.s, { x: 4700, y: 2500 }, OFFICE_START);
    // 대표 자리에 앉아서 말하면 오피스 모두가 받는다(마을은 못 받는다). 서 있으면 공지가 아니다
    await walkTo(c.s, OFFICE_START, OFFICE_BOSS_SEAT);
    for (let i = 0; i < 8; i++) { c.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false }); await wait(200); }
    c.s.emit('sit', true); await wait(300);
    const heardBy = [once(d.s, 'say'), once(e.s, 'say')];
    const fromVillage = [];
    out.s.on('say', (m) => fromVillage.push(m));
    assert.equal((await c.s.emitWithAck('say', '전체 회의 10분 뒤!')).ok, true);
    for (const h of heardBy) assert.deepEqual(await h, { pid: c.me, text: '전체 회의 10분 뒤!', place: 'office', zone: 'boss' });
    await wait(300);
    assert.deepEqual(fromVillage.filter((m) => m.text === '전체 회의 10분 뒤!'), [], 'the village does not hear the office notice');
    // 팀 이름: 오피스 누구나 바꾸고, 방 모두가 받고, 길이·빠르기·장소를 지킨다
    const named = once(e.s, 'teams');
    assert.equal((await d.s.emitWithAck('team:name', { id: 'team1', name: '  마케팅   드림팀 ' })).ok, true);
    assert.deepEqual((await named).teams, { team1: '마케팅 드림팀' });
    assert.equal((await d.s.emitWithAck('team:name', { id: 'team2', name: '또' })).ok, false, 'once per 5 s');
    assert.equal((await e.s.emitWithAck('team:name', { id: 'team4', name: '가'.repeat(13) })).ok, false, 'too long');
    assert.equal((await e.s.emitWithAck('team:name', { id: 'team4', name: '시.1발 팀' })).ok, false, 'bad words, even split up');
    assert.equal((await e.s.emitWithAck('team:name', { id: 'meet', name: '회의' })).ok, false, 'only team zones');
    assert.equal((await out.s.emitWithAck('team:name', { id: 'team4', name: '마을' })).ok, false, 'only inside the office');
    const late = await t.enter(actor('zg'));
    assert.deepEqual(late.teams, { team1: '마케팅 드림팀' }, 'newcomers get the names');
  } finally { await t.stop(); }
});

test('team names: swear words are caught even when split by dots, spaces or digits, normal names pass', async () => {
  const { hasBadWord } = await import('./badwords.mjs');
  for (const bad of ['시발', '시 발 팀', 'ㅅㅂ', '병1신', 'F*U*C*K', '개.새.끼들']) assert.equal(hasBadWord(bad), true, bad);
  for (const ok of ['마케팅 드림팀', '1팀', 'AI 연구소', '데이터 분석팀', '새싹 4조', 'Growth Hackers']) assert.equal(hasBadWord(ok), false, ok);
});

test('go to someone: next to them, only into places I may enter; admin gathers everyone (no office pass → office door)', async () => {
  const t = await start();
  try {
    const inOffice = async (p) => {
      await walkTo(p.s, p.people.find((q) => q.pid === p.me), OFFICE_DOOR);
      assert.equal((await p.s.emitWithAck('enter', 'office')).ok, true);
    };
    const a = await t.enter(actor('ga', { spaces: ['office'] }));
    await inOffice(a);
    const b = await t.enter(actor('gb')), c = await t.enter(actor('gc', { spaces: ['office'] }));
    // 오피스 컬렉션이 없는 사람은 오피스 안 사람에게 못 간다
    assert.match((await b.s.emitWithAck('goto', a.me)).error, /컬렉션/);
    // 있는 사람은 그 사람 옆으로
    const there = once(a.s, 'where', (v) => v.pid === c.me);
    assert.equal((await c.s.emitWithAck('goto', a.me)).ok, true);
    const v = await there;
    assert.equal(v.place, 'office');
    assert.equal(v.why, 'goto');
    assert.ok(Math.hypot(v.x - OFFICE_START.x, v.y - OFFICE_START.y) < 160, 'right next to a');
    assert.match((await c.s.emitWithAck('goto', a.me)).error, /조금 뒤/, 'once in 3 s');
    assert.equal((await c.s.emitWithAck('goto', 'nobody')).ok, false);
    // 관리자만 모은다
    assert.equal((await b.s.emitWithAck('gather')).ok, false);
    const boss = await t.enter(actor('gboss', { admin: true }));
    await inOffice(boss);
    const called = once(b.s, 'where', (x) => x.pid === b.me);
    const r = await boss.s.emitWithAck('gather');
    assert.deepEqual(r, { ok: true, moved: 3, door: 1 });
    const bv = await called;
    assert.equal(bv.place, 'village', 'no office pass: sent to the office door');
    assert.equal(bv.why, 'gather');
    assert.ok(Math.hypot(bv.x - OFFICE_DOOR.x, bv.y - OFFICE_DOOR.y) < 260);
    assert.match((await boss.s.emitWithAck('gather')).error, /30초/);
  } finally { await t.stop(); }
});

test('summon (GAME-158): the called person comes only after accepting, within a minute, and only into places they may enter', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('sa', { spaces: ['office'] }));
    await walkTo(a.s, a.people.find((q) => q.pid === a.me), OFFICE_DOOR);
    assert.equal((await a.s.emitWithAck('enter', 'office')).ok, true);
    const b = await t.enter(actor('sb')), c = await t.enter(actor('sc', { spaces: ['office'] }));
    // 오피스 컬렉션이 없는 사람도 부를 수 있다(GAME-247: 연 사람이 부르면 손님으로) — 아래 손님 시험에서 따로 본다
    assert.equal((await a.s.emitWithAck('summon', 'nobody')).ok, false);
    // 부르면 상대에게 카드가 가고, 부른 것만으로는 옮겨지지 않는다
    const asked = once(c.s, 'summon');
    assert.equal((await a.s.emitWithAck('summon', c.me)).ok, true);
    assert.deepEqual(await asked, { from: a.me, name: '학생sa' });
    assert.match((await a.s.emitWithAck('summon', c.me)).error, /조금 뒤/, 'once in 10 s');
    // 부르지 않은 사람 이름으로 답하면 안 된다
    assert.equal((await c.s.emitWithAck('summon:answer', { from: b.me, yes: true })).ok, false);
    // 수락하면 부른 사람 옆으로
    const came = once(a.s, 'where', (v) => v.pid === c.me);
    const told = once(a.s, 'summon:reply');
    assert.equal((await c.s.emitWithAck('summon:answer', { from: a.me, yes: true })).ok, true);
    const v = await came;
    assert.equal(v.place, 'office');
    assert.equal(v.why, 'summon');
    assert.equal(v.by, '학생sa');
    assert.ok(Math.hypot(v.x - OFFICE_START.x, v.y - OFFICE_START.y) < 160, 'right next to a');
    assert.deepEqual(await told, { pid: c.me, name: '학생sc', yes: true });
    // 같은 부르기에 두 번 답할 수 없다
    assert.equal((await c.s.emitWithAck('summon:answer', { from: a.me, yes: true })).ok, false);
    // 거절하면 옮겨지지 않고 부른 사람에게 거절이 간다
    const asked2 = once(a.s, 'summon');
    assert.equal((await c.s.emitWithAck('summon', a.me)).ok, true);
    await asked2;
    const no = once(c.s, 'summon:reply');
    assert.equal((await a.s.emitWithAck('summon:answer', { from: c.me, yes: false })).ok, true);
    assert.deepEqual(await no, { pid: a.me, name: '학생sa', yes: false });
  } finally { await t.stop(); }
});

// 불려서 들어가기(GAME-247, 질문지 「존 전체, 나가면 끝」): 연 사람이 부르면 안 열린 사람도 손님으로 그 존에 들어가고, 나가면 다시 못 들어간다
test('guest summon: an opener can call someone without the zone in; once they leave, the door is closed again', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('ga', { spaces: ['office'] }));
    await walkTo(a.s, a.people.find((q) => q.pid === a.me), OFFICE_DOOR);
    assert.equal((await a.s.emitWithAck('enter', 'office')).ok, true);
    const b = await t.enter(actor('gb'));
    const asked = once(b.s, 'summon');
    assert.equal((await a.s.emitWithAck('summon', b.me)).ok, true);
    await asked;
    const came = once(b.s, 'where', (v) => v.pid === b.me);
    assert.equal((await b.s.emitWithAck('summon:answer', { from: a.me, yes: true })).ok, true);
    const v = await came;
    assert.equal(v.place, 'office');
    // 손님 표(GAME-281): 손님에게만, 지금 와 있는 존으로 서명해 준다
    const pass = await b.s.emitWithAck('guest:pass');
    assert.equal(pass.ok, true); assert.equal(pass.zone, 'office');
    assert.equal(JSON.parse(Buffer.from(pass.ticket.split('.')[0], 'base64url').toString()).zone, 'office');
    assert.equal((await a.s.emitWithAck('guest:pass')).ok, false, '존을 연 사람은 손님이 아니다');
    // 오피스를 나가면 손님 자격이 끝난다
    await walkTo(b.s, v, OFFICE_EXIT);
    assert.equal((await b.s.emitWithAck('enter', 'village')).ok, true);
    assert.equal((await b.s.emitWithAck('guest:pass')).ok, false, '나가면 표가 안 나온다');
    await walkTo(b.s, { x: OFFICE_OUTSIDE.x, y: OFFICE_OUTSIDE.y }, OFFICE_DOOR);
    assert.match((await b.s.emitWithAck('enter', 'office')).error ?? '', /갈 수 없어요/);
  } finally { await t.stop(); }
});

test('refresh keeps the place: back into the office only with the office pass', async () => {
  const t = await start();
  try {
    const ok = await t.enter(actor('ra', { spaces: ['office'] }), 'office');
    const mine = ok.people.find((p) => p.pid === ok.me);
    assert.equal(mine.place, 'office');
    assert.ok(Math.hypot(mine.x - OFFICE_START.x, mine.y - OFFICE_START.y) < 80, 'starts at the office entrance');
    const no = await t.enter(actor('rb'), 'office');
    assert.equal(no.people.find((p) => p.pid === no.me).place, 'village', 'no pass: the village');
    const boss = await t.enter(actor('rc', { admin: true }), 'office');
    assert.equal(boss.people.find((p) => p.pid === boss.me).place, 'office', 'admin may');
    const odd = await t.enter(actor('rd', { spaces: ['office'] }), '../x');
    assert.equal(odd.people.find((p) => p.pid === odd.me).place, 'village');
  } finally { await t.stop(); }
});

test('lunch roulette: only in front of it, once in ten seconds, the whole office sees the pick', async () => {
  const t = await start();
  try {
    const { OFFICE_LUNCH, LUNCH_COUNT } = await import('./space.mjs');
    const into = async (n) => {
      const p = await t.enter(actor(n, { spaces: ['office'] }));
      await walkTo(p.s, p.people.find((q) => q.pid === p.me), OFFICE_DOOR);
      assert.equal((await p.s.emitWithAck('enter', 'office')).ok, true);
      return p;
    };
    const a = await into('la'), b = await into('lb'), out = await t.enter(actor('lc'));
    assert.match((await a.s.emitWithAck('lunch')).error, /룰렛 앞/, 'far from the roulette');
    const front = { x: OFFICE_LUNCH.x, y: OFFICE_LUNCH.y + 90 };
    await walkTo(a.s, OFFICE_START, front);
    for (let i = 0; i < 8; i++) { a.s.emit('move', { ...front, go: false, left: false }); await wait(200); }
    const villageHeard = [];
    out.s.on('lunch', (m) => villageHeard.push(m));
    const seen = once(b.s, 'lunch');
    const r = await a.s.emitWithAck('lunch');
    assert.equal(r.ok, true);
    assert.ok(Number.isInteger(r.n) && r.n >= 0 && r.n < LUNCH_COUNT);
    assert.deepEqual(await seen, { pid: a.me, n: r.n });
    assert.match((await a.s.emitWithAck('lunch')).error, /초 뒤에/);
    await wait(300);
    assert.deepEqual(villageHeard, [], 'the village does not hear it');
  } finally { await t.stop(); }
});

test('taking a seat: sitting where someone sits stands them up beside you; 5 s guard; the boss seat changes hands', async () => {
  const t = await start();
  try {
    const { STEAL_SIDE } = await import('./space.mjs');
    const into = async (n) => {
      const p = await t.enter(actor(n, { spaces: ['office'] }));
      await walkTo(p.s, p.people.find((q) => q.pid === p.me), OFFICE_DOOR);
      assert.equal((await p.s.emitWithAck('enter', 'office')).ok, true);
      await walkTo(p.s, OFFICE_START, OFFICE_BOSS_SEAT);
      for (let i = 0; i < 6; i++) { p.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false }); await wait(200); }
      return p;
    };
    const a = await into('sa'), b = await into('sb');
    assert.equal((await a.s.emitWithAck('sit', true)).ok, true);
    // 막 앉은 사람은 5초 동안 지킨다
    assert.match((await b.s.emitWithAck('sit', true)).error, /방금 앉은/);
    await wait(5100);
    const bumped = once(a.s, 'where', (v) => v.pid === a.me);
    assert.equal((await b.s.emitWithAck('sit', true)).ok, true);
    const v = await bumped;
    assert.equal(v.why, 'bumped');
    assert.equal(v.by, '학생sb');
    assert.equal(v.sit, false);
    assert.ok(Math.abs(Math.abs(v.x - OFFICE_BOSS_SEAT.x) - STEAL_SIDE) < 25, 'stands right beside the seat');
    // 대표 자리 공지는 이제 앉은 b의 것
    const heard = once(a.s, 'say', (m) => m.pid === b.me);
    assert.equal((await b.s.emitWithAck('say', '이제 제가 대표예요')).ok, true);
    assert.equal((await heard).zone, 'boss');
    const plain = once(b.s, 'say', (m) => m.pid === a.me);
    assert.equal((await a.s.emitWithAck('say', '앗')).ok, true);
    assert.notEqual((await plain).zone, 'boss', 'the bumped one is no longer the boss');
    // 다시 뺏기도 5초 지킴(막 앉은 b)
    await walkTo(a.s, { x: v.x, y: v.y }, OFFICE_BOSS_SEAT);
    for (let i = 0; i < 4; i++) { a.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false }); await wait(200); }
    assert.match((await a.s.emitWithAck('sit', true)).error, /방금 앉은/);
  } finally { await t.stop(); }
});

test('앉은 채로 남이 앉은 의자까지 다가가도 겹쳐 앉지 않는다(막 앉았으면 내가 일어나고, 아니면 그 사람을 옆에 세운다)', async () => {
  const t = await start();
  try {
    const into = async (n) => {
      const p = await t.enter(actor(n, { spaces: ['office'] }));
      await walkTo(p.s, p.people.find((q) => q.pid === p.me), OFFICE_DOOR);
      assert.equal((await p.s.emitWithAck('enter', 'office')).ok, true);
      await walkTo(p.s, OFFICE_START, OFFICE_BOSS_SEAT);
      for (let i = 0; i < 6; i++) { p.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false }); await wait(200); }
      return p;
    };
    const a = await into('ka'), b = await into('kb');
    assert.equal((await a.s.emitWithAck('sit', true)).ok, true);
    // b는 의자에서 조금 떨어진 곳에서 먼저 앉고(앱이 앉기를 누르자마자 보내는 것과 같다), 걸음으로 의자까지 다가간다
    const near = { x: OFFICE_BOSS_SEAT.x + 60, y: OFFICE_BOSS_SEAT.y };
    for (let i = 0; i < 4; i++) { b.s.emit('move', { ...near, go: false, left: false }); await wait(200); }
    assert.equal((await b.s.emitWithAck('sit', true)).ok, true, '아무도 없는 곳이라 앉는다');
    const up = once(a.s, 'sit', (m) => m.pid === b.me && m.sit === false);
    b.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false });
    await up; // a가 막 앉은 자리라 b가 일어난다
    // 5초 지나 다시: 이번엔 a가 옆으로 비켜난다
    await wait(5100);
    for (let i = 0; i < 4; i++) { b.s.emit('move', { ...near, go: false, left: false }); await wait(200); }
    assert.equal((await b.s.emitWithAck('sit', true)).ok, true);
    const bumped = once(a.s, 'where', (v) => v.pid === a.me);
    b.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false });
    const v = await bumped;
    assert.equal(v.why, 'bumped');
    assert.equal(v.sit, false);
  } finally { await t.stop(); }
});

test('punch: the nearest person in reach gets it and not twice within 0.15s, but quick presses go through', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('pa'));
    const b = await t.enter(actor('pb'));
    const pa = b.people.find((p) => p.pid === a.me), pb = { ...b.people.find((p) => p.pid === b.me) };
    // b가 a 옆으로 걸어간다
    await wait(400);
    for (let i = 0; i < 20 && Math.hypot(pa.x - pb.x, pa.y - pb.y) > 60; i++) {
      const d = Math.hypot(pa.x - pb.x, pa.y - pb.y), k = Math.min(1, 70 / d);
      Object.assign(pb, { x: pb.x + (pa.x - pb.x) * k, y: pb.y + (pa.y - pb.y) * k });
      b.s.emit('move', { x: pb.x, y: pb.y, go: true, left: false });
      await wait(300);
    }
    b.s.emit('move', { x: pb.x, y: pb.y, go: false, left: false });
    await wait(300);
    const hit = once(a.s, 'punch');
    b.s.emit('punch');
    assert.deepEqual(await hit, { from: b.me, to: a.me });
    // 0.15초 안에 또 치면 무시, 0.2초 간격 연타는 다 들어간다
    let more = 0; const h = () => more++; a.s.on('punch', h);
    b.s.emit('punch'); await wait(100);
    assert.equal(more, 0);
    for (let i = 0; i < 5; i++) { await wait(200); b.s.emit('punch'); }
    await wait(300);
    assert.equal(more, 5);
    a.s.off('punch', h);
  } finally { await t.stop(); }
});

test('OX quiz zone: the throne makes a 5-minute king who alone starts a round; only site-signed questions and answers count; wrong side becomes a ghost until the next round', async () => {
  const t = await start();
  try {
    const { THRONE_SEAT, MEDIEVAL_START, KING_MS, GHOST_MS } = await import('./space.mjs');
    const ok = (text) => createHmac('sha256', secret).update(text).digest('base64url');
    const into = async (n, spot) => {
      const p = await t.enter(actor(n, { spaces: ['medieval'] }));
      assert.equal((await p.s.emitWithAck('jump', 'medieval')).ok, true);
      await walkTo(p.s, MEDIEVAL_START, spot);
      for (let i = 0; i < 4; i++) { p.s.emit('move', { ...spot, go: false, left: false }); await wait(150); }
      return p;
    };
    const [k, o, x] = await Promise.all([into('king', THRONE_SEAT), into('o', { x: 2200, y: 3200 }), into('x', { x: 3200, y: 3200 })]);
    // 왕좌가 아닌 사람은 문제를 못 낸다 · 왕좌에 앉으면 5분 왕
    assert.match((await o.s.emitWithAck('ox:start', 'python')).error, /왕만/);
    const crowned = once(o.s, 'king', (v) => v?.pid === k.me);
    assert.equal((await k.s.emitWithAck('sit', true)).ok, true);
    const king = await crowned;
    assert.ok(king.left > KING_MS - 3000 && king.left <= KING_MS);
    assert.match((await k.s.emitWithAck('ox:start', 'cloud')).error, /잘못된/);
    const st = await k.s.emitWithAck('ox:start', 'python');
    assert.equal(st.ok, true);
    const body = JSON.parse(Buffer.from(st.token.split('.')[0], 'base64url').toString());
    assert.deepEqual([body.round, body.category, body.id], [st.round, 'python', actor('king').id]);
    assert.equal(st.token.split('.')[1], ok(`space:oxking:${st.token.split('.')[0]}`));
    // 사이트 서명이 없는 문제는 받지 않는다 · 왕이 아닌 사람은 못 보낸다
    const q = '파이썬 리스트 인덱스는 0부터 시작한다.';
    assert.equal((await k.s.emitWithAck('ox:ask', { round: st.round, statement: q, seconds: 1, sig: 'nope' })).ok, false);
    assert.equal((await o.s.emitWithAck('ox:ask', { round: st.round, statement: q, seconds: 1, sig: ok(`space:oxq:${st.round}:1:${q}`) })).ok, false);
    const shown = once(o.s, 'ox');
    const judgeO = once(o.s, 'ox:judge'), judgeX = once(x.s, 'ox:judge'), judgeK = once(k.s, 'ox:judge');
    assert.equal((await k.s.emitWithAck('ox:ask', { round: st.round, statement: q, seconds: 1, sig: ok(`space:oxq:${st.round}:1:${q}`) })).ok, true);
    assert.deepEqual([(await shown).statement, (await shown).category, (await shown).king], [q, 'python', k.me]);
    // 라운드 중에는 새 문제를 못 낸다
    assert.match((await k.s.emitWithAck('ox:start', 'python')).error, /끝난 뒤/);
    // 시간이 끝나면 선 곳을 서명해 준다(왕좌는 구역 밖)
    const [jo, jx, jk] = await Promise.all([judgeO, judgeX, judgeK]);
    assert.deepEqual([jo.side, jx.side, jk.side], ['O', 'X', '']);
    const tok = JSON.parse(Buffer.from(jx.token.split('.')[0], 'base64url').toString());
    assert.deepEqual([tok.id, tok.round, tok.side], [actor('x').id, st.round, 'X']);
    assert.equal(jx.token.split('.')[1], ok(`space:oxside:${jx.token.split('.')[0]}`));
    // 서명이 틀린 정답은 무시, 맞는 정답이 오면 틀린 쪽은 1분 유령
    const done = once(k.s, 'ox:done');
    o.s.emit('ox:reveal', { round: st.round, answer: 'X', sig: 'bad' });
    x.s.emit('ox:reveal', { round: st.round, answer: 'O', sig: ok(`space:oxa:${st.round}:O`) });
    const d = await done;
    assert.equal(d.answer, 'O');
    assert.deepEqual(d.ghosts.map((g) => g.pid), [x.me]);
    assert.ok(d.ghosts[0].left > GHOST_MS - 3000);
    // 새로 들어온 사람도 왕·유령을 본다
    const late = await t.enter(actor('late', { spaces: ['medieval'] }));
    assert.equal(late.king.pid, k.me); assert.deepEqual(late.ghosts.map((g) => g.pid), [x.me]);
    // 다음 라운드가 시작되면 유령이 풀린다
    const st2 = await k.s.emitWithAck('ox:start', 'marketing');
    assert.equal(st2.ok, true);
    const shown2 = once(x.s, 'ox');
    assert.equal((await k.s.emitWithAck('ox:ask', { round: st2.round, statement: q, seconds: 20, sig: ok(`space:oxq:${st2.round}:20:${q}`) })).ok, true);
    await shown2;
    const late2 = await t.enter(actor('late2', { spaces: ['medieval'] }));
    assert.deepEqual(late2.ghosts, []); assert.equal(late2.ox.round, st2.round); assert.ok(late2.ox.left > 15000);
    // 왕좌에서 일어나 중세 왕국을 나가면 왕이 아니다
    const gone = once(o.s, 'where', (v) => v.pid === k.me);
    await wait(3100); assert.equal((await k.s.emitWithAck('jump', 'village')).ok, true); await gone;
    assert.match((await k.s.emitWithAck('ox:start', 'python')).error, /왕만/);
  } finally { await t.stop(); }
});

// 판타지 모험대(2026-12-06): 중세 왕국 안 나무 아치로만 들어가고, 나가면 중세 왕국. 2026-12-14부터 판타지 컬렉션이 열린 학생도
test('fantasy: admins and students who opened it, only from the medieval arch, and leaving goes back to the medieval kingdom', async () => {
  const t = await start();
  try {
    const boss = await t.enter(actor('fa', { admin: true }), 'medieval'), kid = await t.enter(actor('fb', { spaces: ['office', 'medieval'] }), 'medieval');
    assert.equal(boss.people.find((p) => p.pid === boss.me).place, 'medieval');
    // 새로 고침으로도 학생은 판타지에 들어가지 못한다
    const back = await t.enter(actor('fc', { spaces: ['office', 'medieval'] }), 'fantasy');
    assert.equal(back.people.find((p) => p.pid === back.me).place, 'village');
    assert.equal((await kid.s.emitWithAck('jump', 'fantasy')).ok, false, 'no jump for students');
    // 2026-12-14 학생 공개: 판타지 존이 열린 학생(입장권 spaces에 fantasy)은 들어간다
    const opened = await t.enter(actor('fd', { spaces: ['office', 'medieval', 'fantasy'] }), 'medieval');
    assert.equal((await opened.s.emitWithAck('jump', 'fantasy')).ok, true, 'students who opened the fantasy collection may jump');
    assert.equal((await boss.s.emitWithAck('enter', 'fantasy')).ok, false, 'far from the arch');
    const besideEntry = { ...FANTASY_DOOR, y: FANTASY_DOOR.y + 380 };
    await walkTo(boss.s, MEDIEVAL_START, besideEntry);
    assert.match((await boss.s.emitWithAck('enter', 'fantasy')).error, /문 앞/);
    await walkTo(boss.s, besideEntry, FANTASY_DOOR);
    await walkTo(kid.s, MEDIEVAL_START, FANTASY_DOOR);
    const no = await kid.s.emitWithAck('enter', 'fantasy');
    assert.equal(no.ok, false);
    assert.match(no.error, /판타지 모험대/);
    const went = once(boss.s, 'where', (w) => w.pid === boss.me);
    assert.equal((await boss.s.emitWithAck('enter', 'fantasy')).ok, true);
    const w = await went;
    assert.equal(w.place, 'fantasy');
    assert.ok(Math.hypot(w.x - FANTASY_START.x, w.y - FANTASY_START.y) < 60);
    // 판타지에서는 마을로 바로 나가지 못하고(바깥은 중세 왕국), 나가는 아치에서 중세 왕국으로 나간다
    const besideExit = { ...FANTASY_EXIT, y: FANTASY_EXIT.y + 380 };
    await walkTo(boss.s, w, besideExit);
    assert.match((await boss.s.emitWithAck('enter', 'medieval')).error, /문 앞/);
    await walkTo(boss.s, besideExit, FANTASY_EXIT);
    assert.equal((await boss.s.emitWithAck('enter', 'village')).ok, false);
    const out = once(boss.s, 'where', (v) => v.pid === boss.me);
    assert.equal((await boss.s.emitWithAck('enter', 'medieval')).ok, true);
    const v = await out;
    assert.equal(v.place, 'medieval');
    assert.ok(Math.hypot(v.x - FANTASY_OUTSIDE.x, v.y - FANTASY_OUTSIDE.y) < 60 && Math.hypot(v.x - FANTASY_DOOR.x, v.y - FANTASY_DOOR.y) > 80, 'outside the arch, not on it');
  } finally { await t.stop(); }
});

test('strike duel (GAME-103): after yes with strike, hits on the foe are counted and both get a signed result, even if one leaves', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('sa'));
    const b = await t.enter(actor('sb'));
    const pa = b.people.find((p) => p.pid === a.me), pb = { ...b.people.find((p) => p.pid === b.me) };
    await wait(400);
    for (let i = 0; i < 20 && Math.hypot(pa.x - pb.x, pa.y - pb.y) > 60; i++) {
      const d = Math.hypot(pa.x - pb.x, pa.y - pb.y), k = Math.min(1, 70 / d);
      Object.assign(pb, { x: pb.x + (pa.x - pb.x) * k, y: pb.y + (pa.y - pb.y) * k });
      b.s.emit('move', { x: pb.x, y: pb.y, go: true, left: false });
      await wait(300);
    }
    b.s.emit('move', { x: pb.x, y: pb.y, go: false, left: false });
    await wait(300);
    const id = '12345678-1234-1234-1234-123456789abc';
    assert.equal((await a.s.timeout(3000).emitWithAck('duel', { to: b.me, id, what: 'ask' })).ok, true);
    const on = once(a.s, 'fight', (f) => f.on);
    assert.equal((await b.s.timeout(3000).emitWithAck('duel', { to: a.me, id, what: 'yes', strike: true })).ok, true);
    assert.ok((await on).strike);
    b.s.emit('punch'); await wait(200); // 카운트다운 중에는 세지 않는다
    await wait(3800);
    const score = once(a.s, 'strike');
    b.s.emit('punch');
    assert.equal((await score).hits[b.me], 1);
    await wait(200); b.s.emit('punch'); await wait(200); a.s.emit('punch'); await wait(200);
    a.s.disconnect(); // 지고 있는 쪽이 나가도 결과는 남은 사람에게 간다
    const end = await new Promise((res, rej) => { const x = setTimeout(() => rej(Error('strike:end timeout')), 12000); b.s.once('strike:end', (d) => { clearTimeout(x); res(d); }); });
    assert.equal(end.id, id);
    assert.equal(end.hits[b.me], 2);
    assert.equal(end.hits[a.me], 1);
    const [data, sig] = end.token.split('.');
    assert.equal(sig, createHmac('sha256', secret).update(`space:strike:${data}`).digest('base64url'));
    const body = JSON.parse(Buffer.from(data, 'base64url').toString());
    assert.deepEqual(body.hits, [1, 2]);
    assert.deepEqual(body.ids, [actor('sa').id, actor('sb').id]);
  } finally { await t.stop(); }
});

test('내 집으로 가기: 집 문 앞으로만, 연 존만, 3초에 한 번', async () => {
  const t = await start();
  try {
    const p = await t.enter(actor('homer', { spaces: ['medieval'] }));
    const where = new Promise((ok) => p.s.once('where', ok));
    assert.equal((await p.s.emitWithAck('housego', 'm2')).ok, true);
    const w = await where;
    assert.equal(w.place, 'medieval'); assert.equal(w.why, 'house');
    assert.ok(Math.abs(w.x - 5060) <= 20 && Math.abs(w.y - 2760) <= 10);
    assert.match((await p.s.emitWithAck('housego', 'm1')).error, /조금 뒤/);
    assert.equal((await p.s.emitWithAck('housego', 'x9')).ok, false);
    await wait(3100);
    assert.match((await p.s.emitWithAck('housego', 'f1')).error, /판타지/);
  } finally { await t.stop(); }
});

test('집 안(GAME-212): 그 집 문 앞에서만 들어가고, 안에서는 같은 집 사람끼리 있고, 나오면 문 앞이다', async () => {
  const t = await start();
  try {
    const me = actor('roomer', { spaces: ['medieval'] });
    const p = await t.enter(me);
    const next = () => new Promise((ok) => p.s.once('where', ok));
    assert.match((await p.s.emitWithAck('enter', 'house:m2')).error, /들어가지|문 앞/); // 마을에서는 못 들어간다
    let w = next();
    assert.equal((await p.s.emitWithAck('housego', 'm2')).ok, true); await w;
    assert.equal((await p.s.emitWithAck('enter', 'house:m1', hpass(me, 'm1'))).ok, false); // 다른 집 문은 멀다
    assert.equal((await p.s.emitWithAck('enter', 'house:x9')).ok, false);
    assert.match((await p.s.emitWithAck('enter', 'house:m2')).error, /들어갈 수 없어요/); // 들어가기 표가 없으면 못 들어간다(GAME-222)
    assert.match((await p.s.emitWithAck('enter', 'house:m2', hpass(me, 'm1'))).error, /들어갈 수 없어요/); // 다른 집 표
    assert.match((await p.s.emitWithAck('enter', 'house:m2', hpass(actor('someone'), 'm2'))).error, /들어갈 수 없어요/); // 남의 표
    w = next();
    assert.equal((await p.s.emitWithAck('enter', 'house:m2', hpass(me, 'm2'))).ok, true);
    let v = await w;
    assert.equal(v.place, 'house:m2'); assert.ok(Math.abs(v.x - 1200) <= 20 && Math.abs(v.y - 1540) <= 10);
    assert.equal((await p.s.emitWithAck('enter', 'village')).ok, false); // 집에서는 그 집이 있는 존으로만 나간다
    w = next();
    assert.equal((await p.s.emitWithAck('enter', 'medieval')).ok, true);
    v = await w;
    assert.equal(v.place, 'medieval'); assert.ok(Math.abs(v.x - 5060) <= 20 && Math.abs(v.y - 2790) <= 10);
  } finally { await t.stop(); }
});

test('집 출입(GAME-222): 집주인이 출입을 좁히면 못 있을 사람만 문 앞으로, 집 안으로는 가기 · 부르기 안 된다', async () => {
  const t = await start();
  try {
    const team = 'ab'.repeat(8);
    const [oa, ga, fa, ta] = [actor('owner1', { spaces: ['medieval'] }), actor('guest1', { spaces: ['medieval'] }), actor('friend1', { spaces: ['medieval'] }), actor('mate1', { spaces: ['medieval'], team })];
    const [o, g, f, m] = [await t.enter(oa), await t.enter(ga), await t.enter(fa), await t.enter(ta)];
    for (const [p, a] of [[o, oa], [g, ga], [f, fa], [m, ta]]) {
      let w = once(p.s, 'where', (v) => v.why === 'house'); assert.equal((await p.s.emitWithAck('housego', 'm2')).ok, true); await w;
      w = once(p.s, 'where', (v) => v.place === 'house:m2'); assert.equal((await p.s.emitWithAck('enter', 'house:m2', hpass(a, 'm2'))).ok, true); await w;
    }
    const pol = (mode, more = {}) => signAs('hpol', { owner: oa.id, house: 'm2', mode, allow: [fa.id], team, exp: Date.now() + 120000, ...more });
    assert.equal((await g.s.emitWithAck('house:policy', pol('me'))).ok, false); // 집주인 표를 손님이 보냈다
    assert.equal((await o.s.emitWithAck('house:policy', pol('me', { exp: Date.now() - 1 }))).ok, false);
    const told = once(g.s, 'house:out');
    const r = await o.s.emitWithAck('house:policy', pol('invited'));
    assert.deepEqual(r, { ok: true, out: 1 }); // 초대받은 친구 · 같은 팀은 남고, 손님만 나간다
    assert.match(await told, /초대받은 사람만/);
    assert.equal((await o.s.emitWithAck('house:policy', pol('me'))).out, 2); // 이제 친구 · 팀원도 나간다
    // 집 안에 있는 사람에게 가기 · 집 안으로 부르기는 안 된다(들어가기 표 없이 들어오는 길)
    assert.match((await g.s.emitWithAck('goto', o.me)).error, /집 안에 있어요/);
    assert.match((await o.s.emitWithAck('summon', g.me)).error, /집 안으로는/);
  } finally { await t.stop(); }
});

test('의뢰판 이동하기: 정해 둔 자리로만, 연 존만, 3초에 한 번', async () => {
  const t = await start();
  try {
    const p = await t.enter(actor('quester', { spaces: ['medieval'] }));
    const where = new Promise((ok) => p.s.once('where', ok));
    assert.equal((await p.s.emitWithAck('questgo', 'train')).ok, true);
    const w = await where;
    assert.equal(w.place, 'medieval'); assert.equal(w.why, 'quest');
    assert.ok(Math.abs(w.x - 4200) <= 20 && Math.abs(w.y - 760) <= 10);
    assert.match((await p.s.emitWithAck('questgo', 'photo')).error, /조금 뒤/);
    assert.equal((await p.s.emitWithAck('questgo', 'nowhere')).ok, false);
    await wait(3100);
    assert.match((await p.s.emitWithAck('questgo', 'forest')).error, /판타지/);
  } finally { await t.stop(); }
});

test('dragon: Z pressed quickly over and over keeps switching between walking and flying', async () => {
  const t = await start();
  try {
    const a = await enter2(t, actor(301, { pet: 'mars4' })), b = await enter2(t, actor(302));
    for (let i = 0; i < 12; i++) {
      // 내리기 → 날기(타기+날기) 한 번이 Z 두 번
      // 화면은 연타를 0.4초(RIDE_GAP)마다 하나만 보낸다. 10초 동안 24번 눌러도 막히지 않아야 한다(예전엔 6번에서 멈췄다)
      let got = once(b.s, 'ride', (d) => d.pid === a.pid && d.walk === true); a.s.emit('ride', false); await got; await wait(400);
      got = once(b.s, 'fly', (d) => d.pid === a.pid && d.fly === true); a.s.emit('ride', true); a.s.emit('fly', true); await got; await wait(400);
    }
  } finally { await t.stop(); }
});
async function enter2(t, a) { const r = await t.enter(a); return { s: r.s, pid: r.me }; }

// 날개(2026-12-14 학생 공개 「모든 존에서 되게」): 입장권의 날개가 모두에게 보이고, 날개로 날기도 모두에게 알린다. 엉뚱한 날개는 입장권째 거절
test('wings: everyone sees the worn wing, wing wearers can fly anywhere, unknown wings are refused', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('wa', { wing: 'firefly' })), b = await t.enter(actor('wb'));
    assert.equal(b.people.find((p) => p.pid === a.me)?.wing, 'firefly');
    assert.equal(b.people.find((p) => p.pid === b.me)?.wing, undefined);
    const flew = once(b.s, 'fly', (d) => d.pid === a.me && d.fly === true);
    a.s.emit('fly', true);
    await flew;
    // 날개 없는 사람(드래곤도 없음)은 날 수 없다
    let none = false;
    b.s.emit('fly', true);
    a.s.on('fly', (d) => { if (d.pid === b.me) none = true; });
    await wait(300);
    assert.equal(none, false);
    // 날개를 벗으면(새 입장권) 모두에게 날개 없이 보이고 내려앉는다
    const landed = once(b.s, 'fly', (d) => d.pid === a.me && d.fly === false);
    const seen = once(b.s, 'profile', (d) => d.pid === a.me);
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('wa', { exp: Date.now() + 90000 }))), { ok: true });
    await landed;
    assert.equal((await seen).wing, undefined);
    await assert.rejects(t.enter(actor('wc', { wing: 'rocket' })));
  } finally { await t.stop(); }
});

// 얼굴 꾸미기(GAME-244): 입장권의 꾸미기가 모두에게 보이고, 바꾸면(새 입장권) 바로 따라간다. 모양이 틀린 값은 입장권째 거절
test('face deco: everyone sees the worn deco, changes follow the new ticket, malformed deco is refused', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('da', { deco: 'ear-cat:0:-150:260:0,star:75:45:35:-10' })), b = await t.enter(actor('db'));
    assert.equal(b.people.find((p) => p.pid === a.me)?.deco, 'ear-cat:0:-150:260:0,star:75:45:35:-10');
    assert.equal(b.people.find((p) => p.pid === b.me)?.deco, undefined);
    const seen = once(b.s, 'profile', (d) => d.pid === a.me);
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('da', { deco: 'hat-crown:0:-175:150:0', exp: Date.now() + 90000 }))), { ok: true });
    assert.equal((await seen).deco, 'hat-crown:0:-175:150:0');
    const off = once(b.s, 'profile', (d) => d.pid === a.me);
    assert.deepEqual(await a.s.emitWithAck('profile', sign(actor('da', { exp: Date.now() + 100000 }))), { ok: true });
    assert.equal((await off).deco, undefined);
    await assert.rejects(t.enter(actor('dc', { deco: 'star:1:2:3' })));
    await assert.rejects(t.enter(actor('dd', { deco: 'STAR:0:0:30:0' })));
    await assert.rejects(t.enter(actor('de', { deco: Array(9).fill('star:0:0:30:0').join(',') })));
  } finally { await t.stop(); }
});

test('spirit spring (GAME-166k): asking away from the spring is refused and the limit stays 5', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('a'));
    assert.equal((await a.s.emitWithAck('spirit:spring')).ok, false);
    assert.equal(a.spiritQuota.limit, 5);
  } finally { await t.stop(); }
});

test('team lock (GAME-190): 팀장이 잠그면 같은 팀원은 드나들고, 다른 사람은 못 들어간다', async () => {
  const t = await start();
  try {
    const team = 'a'.repeat(16), zone = { x: 1000, y: 1380 };
    assert.throws(() => verifySpaceTicket(sign(actor(1, { team: 'x' })), secret));
    assert.throws(() => verifySpaceTicket(sign(actor(1, { team, lead: 'yes' })), secret));
    const lead = await t.enter(actor('lead', { admin: true, team, lead: true }), 'office');
    const mate = await t.enter(actor('mate', { admin: true, team }), 'office');
    const other = await t.enter(actor('other', { admin: true, team: 'b'.repeat(16) }), 'office');
    await walkTo(lead.s, OFFICE_START, zone);
    const first = new Promise((res) => other.s.once('locks', (l, i) => res([l, i])));
    assert.deepEqual(await lead.s.emitWithAck('team:lock', true), { ok: true });
    const [locks, info] = await first;
    assert.equal(info.team, true);
    assert.deepEqual(locks.team1.sort(), [lead.me, mate.me].sort());
    // 나중에 들어온 팀원도 바로 들어 있다
    const added = once(lead.s, 'locks', (l) => l.team1?.length === 3);
    const late = await t.enter(actor('late', { admin: true, team }), 'office');
    assert.ok((await added).team1.includes(late.me));
    assert.ok(late.locks.team1.includes(late.me));
    // 순간 이동: 팀원은 가고, 다른 팀은 못 간다
    assert.equal((await mate.s.emitWithAck('goto', lead.me)).ok, true);
    assert.match((await other.s.emitWithAck('goto', lead.me)).error, /잠긴 팀 방/);
    // 팀장이 아닌 사람이 잠그면 예전처럼 안에 있는 사람만
    await lead.s.emitWithAck('team:lock', false);
    const plain = new Promise((res) => { const h = (l, i) => { if (i?.on) { other.s.off('locks', h); res([l, i]); } }; other.s.on('locks', h); });
    assert.deepEqual(await mate.s.emitWithAck('team:lock', true), { ok: true });
    const [l2, i2] = await plain;
    assert.equal(i2.team, undefined);
    assert.deepEqual(l2.team1.sort(), [lead.me, mate.me].sort());
  } finally { await t.stop(); }
});

test('hide and seek (GAME-189): 모집 → 숨기 → 술래가 6번으로 치면 들키고, 다 찾으면 술래가 이긴다', async () => {
  let clock = Date.now();
  const t = await start({ now: () => clock });
  try {
    const a = await t.enter(actor('ha')), b = await t.enter(actor('hb')), c = await t.enter(actor('hc'));
    const by = new Map([[a.me, a], [b.me, b], [c.me, c]]);
    assert.equal((await b.s.emitWithAck('hide:join')).ok, false);
    const opened = once(c.s, 'hide', (h) => h?.phase === 'gather');
    assert.deepEqual(await a.s.emitWithAck('hide:open'), { ok: true });
    await opened;
    assert.equal((await b.s.emitWithAck('hide:open')).ok, false);
    const full = once(a.s, 'hide', (h) => h?.players.length === 3);
    assert.deepEqual(await b.s.emitWithAck('hide:join'), { ok: true });
    assert.deepEqual(await c.s.emitWithAck('hide:join'), { ok: true });
    await full;
    const hiding = once(a.s, 'hide', (h) => h?.phase === 'hiding');
    clock += 20500;
    const h = await hiding;
    const seeker = by.get(h.seeker), hiders = h.hiders.map((pid) => by.get(pid));
    assert.equal(hiders.length, 2);
    // 숨는 시간의 술래는 못 움직인다
    const back = once(seeker.s, 'place');
    seeker.s.emit('move', { x: 2000, y: 1500, go: true, left: false });
    await back;
    // 숨는 시간에는 쳐도 안 들킨다
    seeker.s.emit('punch');
    await wait(200);
    const seek = once(a.s, 'hide', (v) => v?.phase === 'seek');
    clock += 30500;
    await seek;
    // 술래가 숨은 사람 곁으로 걸어가서 친다. 한 명씩 들킨다
    const spot = (x) => x.people.find((p) => p.pid === x.me);
    const pos = { ...spot(seeker) };
    const goTo = async (to) => {
      for (let i = 0; i < 40 && Math.hypot(to.x - pos.x, to.y - pos.y) > 40; i++) {
        const d = Math.hypot(to.x - pos.x, to.y - pos.y), k = Math.min(1, 60 / d);
        pos.x += (to.x - pos.x) * k; pos.y += (to.y - pos.y) * k;
        clock += 150;
        seeker.s.emit('move', { x: pos.x, y: pos.y, go: true, left: false });
        await wait(20);
      }
      clock += 200;
    };
    await goTo(spot(hiders[0]));
    const f1 = once(a.s, 'hide:found');
    seeker.s.emit('punch');
    assert.equal((await f1).pid, hiders[0].me);
    await goTo(spot(hiders[1]));
    const end = once(a.s, 'hide:end');
    seeker.s.emit('punch');
    const result = await end;
    assert.equal(result.win, 'seeker');
    assert.equal(result.found.length, 2);
  } finally { await t.stop(); }
});

test('hide and seek (GAME-196·197): 참가 중에는 다른 존으로 못 가고, 잠깐 끊겼다 돌아와도 같은 번호로 판에 남는다', async () => {
  let clock = Date.now();
  const t = await start({ now: () => clock });
  try {
    const acts = { ra: actor('ra'), rb: actor('rb', { spaces: ['office'] }), rc: actor('rc') };
    const a = await t.enter(acts.ra), b = await t.enter(acts.rb), c = await t.enter(acts.rc);
    const key = new Map([[a.me, 'ra'], [b.me, 'rb'], [c.me, 'rc']]), by = new Map([[a.me, a], [b.me, b], [c.me, c]]);
    assert.deepEqual(await a.s.emitWithAck('hide:open'), { ok: true });
    const full = once(a.s, 'hide', (h) => h?.players.length === 3);
    await b.s.emitWithAck('hide:join'); await c.s.emitWithAck('hide:join');
    await full;
    // 모집 중에도 다른 존으로 못 간다
    assert.match((await b.s.emitWithAck('enter', 'office')).error, /숨바꼭질/);
    const hiding = once(a.s, 'hide', (h) => h?.phase === 'hiding');
    clock += 20500;
    const h = await hiding;
    assert.match((await b.s.emitWithAck('enter', 'office')).error, /숨바꼭질/);
    // 숨는 사람 하나가 끊겼다가 바로 돌아온다: 번호가 같고 판에 그대로 있다
    const seeker = by.get(h.seeker), [h1, h2] = h.hiders.map((pid) => by.get(pid));
    const gone = once(seeker.s, 'leave');
    h1.s.disconnect();
    await gone;
    const again = await t.enter(acts[key.get(h1.me)]);
    assert.equal(again.me, h1.me);
    assert.ok(again.hide.hiders.includes(h1.me));
    assert.equal(again.hide.players.length, 3);
    // 20초 넘게 안 돌아오면 판에서 빠진다
    const gone2 = once(seeker.s, 'leave');
    h2.s.disconnect();
    await gone2;
    const dropped = once(seeker.s, 'hide', (v) => v?.players.length === 2);
    clock += 21000;
    const v = await dropped;
    assert.ok(!v.players.includes(h2.me));
    const late = await t.enter(acts[key.get(h2.me)]);
    assert.notEqual(late.me, h2.me);
  } finally { await t.stop(); }
});

test('hide and seek (2026-12-30): 모집한 사람의 존에서 하고, 아직 안 연 사람은 그 판 동안만 손님으로 온다', async () => {
  let clock = Date.now();
  const t = await start({ now: () => clock });
  try {
    const a = await t.enter(actor('ha', { spaces: ['office'] }), 'office'), b = await t.enter(actor('hb')), c = await t.enter(actor('hc', { spaces: ['office', 'medieval'] }), 'medieval');
    const place = (r, pid) => r.people.find((p) => p.pid === pid)?.place;
    assert.equal(place(a, a.me), 'office');
    const open = once(b.s, 'hide', (h) => h?.phase === 'gather');
    assert.deepEqual(await a.s.emitWithAck('hide:open'), { ok: true });
    assert.equal((await open).zone, 'office');
    // 오피스를 안 연 b도 들어온다
    const moved = once(a.s, 'where', (v) => v.pid === b.me), moved2 = once(a.s, 'where', (v) => v.pid === c.me);
    assert.deepEqual(await b.s.emitWithAck('hide:join'), { ok: true });
    assert.deepEqual(await c.s.emitWithAck('hide:join'), { ok: true });
    assert.equal((await moved).place, 'office'); assert.equal((await moved2).place, 'office');
    // 손님에게 오피스 미션 표는 주지 않는다. 끝날 때까지 어떤 방법으로도 못 나간다
    assert.equal((await b.s.emitWithAck('guest:pass')).ok, false);
    assert.match((await c.s.emitWithAck('jump', 'medieval')).error, /숨바꼭질/);
    assert.match((await a.s.emitWithAck('jump', 'village')).error, /숨바꼭질/);
    const hiding = once(a.s, 'hide', (h) => h?.phase === 'hiding');
    clock += 20500; assert.equal((await hiding).players.length, 3);
    const seek = once(a.s, 'hide', (h) => h?.phase === 'seek');
    clock += 30500; await seek;
    // 끝나면 손님은 바로 마을로, 오피스를 연 c는 돌아갈지 고른다
    const back = once(a.s, 'where', (v) => v.pid === b.me), ask = once(c.s, 'hide:home'), end = once(a.s, 'hide:end');
    clock += 180500;
    assert.equal((await end).win, 'hiders');
    assert.equal((await back).place, 'village');
    assert.deepEqual(await ask, { place: 'medieval' });
    assert.equal((await b.s.emitWithAck('jump', 'office')).ok, false);
    const home = once(a.s, 'where', (v) => v.pid === c.me);
    assert.deepEqual(await c.s.emitWithAck('hide:back'), { ok: true });
    assert.equal((await home).place, 'medieval');
  } finally { await t.stop(); }
});

test('skill (GAME-326): 전설 캐릭터만 쓰고, 기다림 없이 다시 쓴다(1초 안에 겹친 것만 버린다)', async () => {
  let clock = Date.now();
  const t = await start({ now: () => clock });
  try {
    const a = await t.enter(actor('sk', { char: 14 })), b = await t.enter(actor('sl'));
    const seen = once(b.s, 'skill');
    assert.deepEqual(await a.s.emitWithAck('skill'), { ok: true });
    const { n, ...got } = await seen; assert.deepEqual(got, { pid: a.me, char: 14 }); assert.ok(Number.isInteger(n) && n >= 0 && n < 1000);
    assert.deepEqual(await a.s.emitWithAck('skill'), { ok: false });
    clock += 1000;
    assert.deepEqual(await a.s.emitWithAck('skill'), { ok: true });
    assert.match((await b.s.emitWithAck('skill')).error, /전설/);
  } finally { await t.stop(); }
});

test('skill (GAME-333): 희귀 캐릭터는 가장 가까운 한 사람에게만 걸고, 가까이에 아무도 없으면 쓰지 않는다', async () => {
  let clock = Date.now();
  const t = await start({ now: () => clock });
  try {
    const a = await t.enter(actor('ra', { char: 25 }));
    assert.match((await a.s.emitWithAck('skill')).error, /가까이/);
    const b = await t.enter(actor('rb')), c = await t.enter(actor('rc'));
    const spot = (id) => c.people.find((p) => p.pid === id), pa = spot(a.me), gap = (id) => Math.hypot(spot(id).x - pa.x, spot(id).y - pa.y);
    const want = [b.me, c.me].filter((id) => gap(id) <= 200).sort((x, y) => gap(x) - gap(y))[0];
    if (!want) { assert.equal((await a.s.emitWithAck('skill')).ok, false); return; }
    const seen = once(c.s, 'skill');
    assert.deepEqual(await a.s.emitWithAck('skill'), { ok: true }); // 못 쓴 것은 1초 쉬는 것에 넣지 않는다
    assert.equal((await seen).to, want);
  } finally { await t.stop(); }
});

test('summon:cave (GAME-228): calls teammates in any zone only from the cave entrance, and accepting lands at the cave entrance', async () => {
  const t = await start();
  try {
    const a = await t.enter(actor('ca', { spaces: ['fantasy'] }));
    const b = await t.enter(actor('cb', { spaces: ['fantasy'] })), c = await t.enter(actor('cc'));
    // 동굴 입구 앞이 아니면 부를 수 없다
    assert.match((await a.s.emitWithAck('summon:cave', ['학생cb'])).error, /동굴 입구/);
    const landed = once(a.s, 'where', (v) => v.pid === a.me);
    assert.equal((await a.s.emitWithAck('jump', 'fantasy')).ok, true);
    const at = await landed;
    await walkTo(a.s, at, { x: 760, y: 3030 });
    // 판타지 컬렉션이 없는 팀원도 판타지를 연 사람이 부르면 손님으로 온다(GAME-247)
    const asked = once(b.s, 'summon');
    const r = await a.s.emitWithAck('summon:cave', ['학생cb', '학생cc']);
    assert.equal(r.ok, true, r.error);
    assert.equal(r.sent, 2);
    assert.deepEqual(await asked, { from: a.me, name: '학생ca', cave: true });
    assert.match((await a.s.emitWithAck('summon:cave', ['학생cb'])).error, /30초/);
    // 수락하면 동굴 입구 앞으로(why=summon, cave=true)
    const came = once(b.s, 'where', (v) => v.pid === b.me);
    assert.equal((await b.s.emitWithAck('summon:answer', { from: a.me, yes: true })).ok, true);
    const v = await came;
    assert.equal(v.place, 'fantasy');
    assert.equal(v.cave, true);
    assert.ok(Math.abs(v.x - 760) <= 120 && v.y >= 2968 && v.y <= 3100, `at the cave entrance ${v.x},${v.y}`);
    void c;
  } finally { await t.stop(); }
});

test('office team quiz (GAME-284): only the teacher on the boss seat runs it, one right answer scores the team, first team bonus, answer hidden until reveal', async () => {
  const t = await start();
  try {
    const into = async (n, more = {}) => {
      const p = await t.enter(actor(n, { spaces: ['office'], ...more }));
      await walkTo(p.s, p.people.find((q) => q.pid === p.me), OFFICE_DOOR);
      assert.equal((await p.s.emitWithAck('enter', 'office')).ok, true);
      return p;
    };
    const boss = await into('tq-boss', { admin: true }), a = await into('tq-a'), b = await into('tq-b'), c = await into('tq-c');
    const Q = { question: '복습 문제', choices: ['가', '나', '다', '라'], answer: 1 };
    // 대표 자리에 앉기 전에는 못 연다
    assert.match((await boss.s.emitWithAck('tquiz:start', { bonus: true })).error, /대표 자리/);
    // 학생은 대표 자리에 앉아도 못 연다
    await walkTo(a.s, OFFICE_START, OFFICE_BOSS_SEAT);
    for (let i = 0; i < 6; i++) { a.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false }); await wait(200); }
    assert.equal((await a.s.emitWithAck('sit', true)).ok, true);
    assert.match((await a.s.emitWithAck('tquiz:start', {})).error, /강사만/);
    assert.equal((await a.s.emitWithAck('sit', false)).ok, true);
    // a는 1팀 구역, b는 2팀 구역, c는 복도(조를 고른다)
    await walkTo(a.s, OFFICE_BOSS_SEAT, { x: 1000, y: 1250 });
    await walkTo(b.s, OFFICE_START, { x: 2000, y: 1300 });
    await walkTo(boss.s, OFFICE_START, OFFICE_BOSS_SEAT);
    for (let i = 0; i < 6; i++) { boss.s.emit('move', { ...OFFICE_BOSS_SEAT, go: false, left: false }); await wait(200); }
    assert.equal((await boss.s.emitWithAck('sit', true)).ok, true);
    const opened = once(c.s, 'tquiz', (v) => v?.phase === 'idle');
    assert.equal((await boss.s.emitWithAck('tquiz:start', { bonus: true })).ok, true);
    await opened;
    const asked = once(c.s, 'tquiz', (v) => v?.phase === 'ask');
    assert.equal((await boss.s.emitWithAck('tquiz:ask', Q)).ok, true);
    const v = await asked;
    assert.deepEqual(v.question.choices, Q.choices);
    assert.equal(JSON.stringify(v).includes('"answer"'), false, '공개 전에는 정답이 안 간다');
    // c는 조 없이 못 고르고, 조를 고르면 된다. 앱이 다른 조를 보내도 팀 구역이 이긴다
    assert.match((await c.s.emitWithAck('tquiz:pick', { choice: 1 })).error, /조를/);
    assert.deepEqual(await b.s.emitWithAck('tquiz:pick', { choice: 1, team: 'team9' }), { ok: true, team: 'team2' });
    await wait(30);
    assert.deepEqual(await a.s.emitWithAck('tquiz:pick', { choice: 0 }), { ok: true, team: 'team1' });
    assert.deepEqual(await c.s.emitWithAck('tquiz:pick', { choice: 1, team: 'team3' }), { ok: true, team: 'team3' });
    assert.match((await c.s.emitWithAck('tquiz:pick', { choice: 2, team: 'team3' })).error, /바꿀 수 없어요/);
    assert.match((await boss.s.emitWithAck('tquiz:pick', { choice: 1, team: 'team1' })).error, /출제자/);
    assert.equal((await a.s.emitWithAck('tquiz:reveal')).ok, false, '학생은 공개 못 함');
    const shown = once(a.s, 'tquiz', (v) => v?.phase === 'reveal');
    assert.equal((await boss.s.emitWithAck('tquiz:reveal')).ok, true);
    const r = await shown;
    assert.equal(r.last.answer, 1);
    assert.deepEqual(r.scores, { team2: 2, team3: 1 }, '2팀 먼저 맞혀 +1 보너스');
    assert.deepEqual(r.mine, { team: 'team1', choice: 0 }, '공개 뒤에도 내가 고른 것은 보인다');
    const ended = once(b.s, 'tquiz', (v) => v?.phase === 'done');
    assert.equal((await boss.s.emitWithAck('tquiz:end')).ok, true);
    assert.deepEqual((await ended).final, [{ team: 'team2', score: 2, rank: 1 }, { team: 'team3', score: 1, rank: 2 }]);
  } finally { await t.stop(); }
});

test('야시장 가기(GAME-308): 열린 동안 누구나 골목으로, 문제 표는 안 주고, 끝나면 마을로 돌아온다', async () => {
  let clock = Date.parse('2027-01-01T17:59:00+09:00'); // 금요일 저녁 6시 바로 앞
  assert.equal(marketOn(clock), false); assert.equal(marketOn(clock + 60000), true); assert.equal(marketOn(Date.parse('2027-01-04T18:30:00+09:00')), false, '월요일');
  const t = await start({ now: () => clock });
  try {
    const a = await t.enter(actor('ma', { exp: clock + 3600000 }));
    assert.match((await a.s.emitWithAck('market:go')).error, /저녁 6시/);
    clock += 120000;
    const came = once(a.s, 'where');
    assert.equal((await a.s.emitWithAck('market:go')).ok, true);
    const w = await came; assert.equal(w.place, 'golmok'); assert.equal(w.why, 'market'); assert.ok(Math.abs(w.x - MARKET_SPOT.x) < 140);
    assert.equal((await a.s.emitWithAck('guest:pass')).ok, false, '가게 문제는 열리지 않는다');
    const back = once(a.s, 'where');
    clock = Date.parse('2027-01-02T00:00:05+09:00');
    const v = await back; assert.equal(v.place, 'village'); assert.equal(v.why, 'market-end');
  } finally { await t.stop(); }
});

test('그림으로 말해요: 앞 꼴등의 낙서는 그 사람이 참가한 새 판이 끝날 때만 사라진다', async () => {
  let clock = Date.now();
  const memory = new Map();
  const t = await start({ now: () => clock }, memory);
  try {
    const all = [];
    for (let i = 0; i < 4; i++) all.push(await t.enter(actor(`낙서${i}`, { exp: clock + 60000 })));
    const byPid = new Map(all.map((x) => [x.me, x]));
    const signWord = (game, round, word) => createHmac('sha256', secret).update(`space:draww:${game}:${round}:${word}`).digest('base64url'); // 홀수 문제는 다른 정답과 뜻이 딸린 제시어로
    const fullWord = (game, round) => { const word = 'MCP', also = ['엠씨피'], mean = '이어 주는 방식'; return { word, also, mean, sig: createHmac('sha256', secret).update(`space:draww2:${game}:${round}:${JSON.stringify([word, also, mean])}`).digest('base64url') }; };
    /** 한 판을 끝까지: hitter가 있으면 그 사람이 할 수 있을 때마다 맞힌다. 꼴등과 낙서를 돌려준다 */
    const game = async (crew, hitter) => {
      assert.ok((await crew[0].s.emitWithAck('draw:open')).ok);
      for (const x of crew.slice(1)) assert.ok((await x.s.emitWithAck('draw:join')).ok);
      const next = (ok) => once(all[0].s, 'draw', ok);
      let v = next((d) => d?.phase === 'pick'); clock += 30001; v = await v;
      while (v.phase === 'pick') {
        const drawer = byPid.get(v.drawer), round = v.round;
        const drawn = next((d) => d?.phase === 'draw');
        if (round % 2) assert.equal((await drawer.s.emitWithAck('draw:choose', { ...fullWord(v.id, round), also: ['아무거나'] })).ok, false, '서명과 다르면 안 받는다');
        assert.ok((await drawer.s.emitWithAck('draw:choose', round % 2 ? fullWord(v.id, round) : { word: '사과', sig: signWord(v.id, round, '사과') })).ok);
        await drawn;
        const shown = next((d) => d?.phase === 'reveal');
        if (hitter && hitter !== v.drawer) await byPid.get(hitter).s.emitWithAck('draw:guess', round % 2 ? '엠씨피' : '사과'); else clock += 70001;
        await shown;
        const after = next((d) => d?.phase === 'pick' && d.round !== round || d?.phase === 'doodle'); clock += 5001; v = await after;
      }
      const loser = v.loser, friend = crew.find((x) => x.me !== loser), seen = once(byPid.get(loser).s, 'draw:line');
      friend.s.emit('draw:line', { p: [1, 1, 9, 9], i: 'z1' }); await seen;
      const events = [], on = (d) => events.push(d); all[0].s.on('doodle', on);
      const over = once(all[0].s, 'doodle', (d) => d.pid === loser && d.strokes.length === 1); clock += 40001; await over;
      all[0].s.off('doodle', on); clock += 30001;
      return { loser, events };
    };
    const one = await game(all.slice(0, 3), null);
    assert.equal(one.events.length, 1);
    // 앞 꼴등이 빠진 판: 두 사람 다 낙서가 남는다
    const two = await game(all.filter((x) => x.me !== one.loser), null);
    assert.notEqual(two.loser, one.loser);
    assert.ok(!two.events.some((d) => d.pid === one.loser), '참가하지 않은 앞 꼴등은 그대로');
    // 첫 꼴등만 다시 참가한 판: 그 사람 것만 지워진다
    const three = await game(all.filter((x) => x.me !== two.loser), one.loser);
    assert.notEqual(three.loser, one.loser);
    assert.deepEqual(three.events.find((d) => d.pid === one.loser)?.strokes, [], '참가한 앞 꼴등은 깨끗해진다');
    assert.ok(!three.events.some((d) => d.pid === two.loser));
    // 새로 들어온 사람에게도 남아 있는 낙서만 간다
    const s = t.open(sign(actor('구경', { exp: clock + 60000 }))), got = []; s.on('doodle', (d) => got.push(d.pid)); const w = once(s, 'welcome'); s.connect(); await w; await wait(100);
    assert.deepEqual(got.sort(), [two.loser, three.loser].sort());
    // 서버를 다시 켜도 남은 두 사람의 낙서는 그대로 이어지고, 6시간이 지난 것은 사라진다
    const names = [two.loser, three.loser].map((pid) => all.findIndex((x) => x.me === pid));
    assert.equal(memory.get('doodles').length, 2);
    const again = await start({ now: () => clock }, memory);
    try {
      const back = again.open(sign(actor(`낙서${names[0]}`, { exp: clock + 60000 }))), mine = once(back, 'doodle'); back.connect();
      const d = await mine;
      assert.equal(d.strokes.length, 1); assert.ok(d.until > clock && d.until <= clock + 6 * 3600 * 1000);
    } finally { await again.stop(); }
    clock += 6 * 3600 * 1000;
    const late = await start({ now: () => clock }, memory);
    try {
      const x = late.open(sign(actor(`낙서${names[0]}`, { exp: clock + 60000 }))), seen = []; x.on('doodle', (v) => seen.push(v)); const w2 = once(x, 'welcome'); x.connect(); await w2; await wait(150);
      assert.equal(seen.length, 0);
    } finally { await late.stop(); }
  } finally { await t.stop(); }
});

test('그림으로 말해요: 잠깐 끊겼다 돌아오면 같은 번호로 이어서 하고, 그리던 사람은 제 단어를 다시 받는다', async () => {
  let clock = Date.now();
  const t = await start({ now: () => clock });
  try {
    const acts = [0, 1, 2, 3].map((i) => actor(`끊김${i}`, { exp: clock + 10 * 60000 })), all = [];
    for (const a of acts) all.push(await t.enter(a));
    const of = (pid) => all.findIndex((x) => x.me === pid);
    await all[0].s.emitWithAck('draw:open'); for (const x of all.slice(1)) await x.s.emitWithAck('draw:join');
    const watch = (seat, ok) => once(all[seat].s, 'draw', ok);
    const picking = watch(0, (d) => d?.phase === 'pick'); clock += 30001; const v = await picking;
    const d = of(v.drawer), w = (d + 1) % 4, x = (d + 2) % 4; // d: 그리는 사람, w: 지켜보는 사람, x: 끝내 안 돌아오는 사람
    const drawn = watch(w, (q) => q?.phase === 'draw');
    await all[d].s.emitWithAck('draw:choose', { word: '사과', sig: createHmac('sha256', secret).update(`space:draww:${v.id}:1:사과`).digest('base64url') });
    await drawn;
    const gone = once(all[w].s, 'leave'); all[d].s.disconnect(); await gone;
    const again = await t.enter(acts[d]);
    assert.equal(again.me, v.drawer);
    assert.equal((await once(again.s, 'draw:resume')).word, '사과');
    assert.equal((await all[w].s.emitWithAck('draw:guess', '배')).ok, true, '판이 이어진다');
    const gone2 = once(all[w].s, 'leave'); all[x].s.disconnect(); await gone2;
    // 한참 뒤에 돌아와도 그 판이 끝나기 전이면 점수와 자리가 그대로다
    clock += 60000;
    const here = watch(w, (q) => q?.players.every((p) => !p.away)), late = await t.enter(acts[x]);
    assert.equal(late.me, all[x].me);
    assert.equal((await here).players.length, 4);
    // 그리던 사람이 안 돌아오면 15초 뒤 다음 사람이 그린다
    const left = once(all[w].s, 'leave'); again.s.disconnect(); await left;
    const next = watch(w, (q) => q?.phase === 'pick' && q.round === 2); clock += 1; await new Promise((r) => setTimeout(r, 700)); clock += 15001;
    const n = await next; assert.notEqual(n.drawer, v.drawer); assert.ok(n.players.find((p) => p.pid === v.drawer).away);
  } finally { await t.stop(); }
});
