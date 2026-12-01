import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as world from '../lib/space/world.ts';
import {GUIDE, NPCS, STEPS, isStep, nearNpc, nextStep} from '../lib/space/npcs.ts';

const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
const same = (name) => { const m = server.match(new RegExp(`export const ${name} = (.+);`)); return m && Function(`return (${m[1]})`)(); };

test('the map and the live server agree', () => {
  for (const name of ['AREA', 'START', 'SPEED', 'MAX_TEXT', 'QUIET']) assert.deepEqual(same(name), world[name], name);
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

test('joining and pictures need the same site and an admin', () => {
  const api = readFileSync(new URL('../app/api/space/[action]/route.ts', import.meta.url), 'utf8');
  const order = ["headers.get('origin')", 'await checkAdmin(', "me.access !== 'admin'", 'readLooks(keys', 'spaceTicket(secret'].map((s) => api.indexOf(s));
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
