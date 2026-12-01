import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as world from '../lib/space/world.ts';
import {NEAR, SPOT, videoId} from '../lib/space/screen.ts';
import * as screen from '../chat-server/screen.mjs';
import {GUIDE, NPCS, STEPS, isStep, nearNpc, nextStep} from '../lib/space/npcs.ts';

const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
const same = (name) => { const m = server.match(new RegExp(`export const ${name} = (.+);`)); return m && Function(`return (${m[1]})`)(); };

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
