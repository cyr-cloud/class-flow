import test from 'node:test';
import assert from 'node:assert/strict';
import { io } from 'socket.io-client';
import { createChatServer } from './server.mjs';
import { MAX_IP, readRing, signRing } from './live.mjs';

const secret = 'local-test-only-secret-'.repeat(3), origin = 'http://127.0.0.1:3311';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function start() {
  const server = createChatServer({ join: async () => {}, snapshot: async () => ({}), command: async () => {} }, { secret, origins: [origin] });
  await new Promise((r) => server.http.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.http.address().port}`, sockets = [];
  const open = (auth, from = origin) => { const s = io(`${base}/live`, { auth, transports: ['websocket'], extraHeaders: { Origin: from }, reconnection: false, forceNew: true }); sockets.push(s); s.rings = []; s.on('ring', (x) => s.rings.push(x)); return new Promise((res) => { s.on('connect', () => res(s)); s.on('connect_error', (e) => res(e.message)); }); };
  const ring = (data, key = secret, raw) => { const body = raw ?? JSON.stringify({ at: Date.now(), ...data }); return fetch(`${base}/ring`, { method: 'POST', headers: { 'x-ring-signature': signRing(body, key) }, body }).then((r) => r.status); };
  return { base, open, ring, server, stop: async () => { sockets.forEach((s) => s.disconnect()); await server.close(); } };
}

test('ring reaches only the same lesson, and carries nothing but a number', async () => {
  const t = await start();
  const [a, b] = [await t.open({ room: 'one' }), await t.open({ room: 'two' })];
  assert.equal(await t.ring({ room: 'one', r: 7, k: 't' }), 200);
  await wait(80);
  assert.deepEqual(a.rings, [{ r: 7, k: 't' }]);
  assert.deepEqual(b.rings, []);
  await t.stop();
});

test('forged, stale, oversized or malformed rings are refused and nobody hears them', async () => {
  const t = await start();
  const a = await t.open({ room: 'one' });
  assert.equal(await t.ring({ room: 'one', r: 1, k: 't' }, 'x'.repeat(40)), 403);
  assert.equal(await t.ring({ room: 'one', r: 1, k: 't', at: Date.now() - 120000 }), 403);
  for (const bad of [{ room: 'a b', r: 1, k: 't' }, { room: 'one', r: -1, k: 't' }, { room: 'one', r: 'x', k: 't' }, { room: 'one', r: 1, k: 'z' }]) assert.equal(await t.ring(bad), 403);
  assert.equal(await t.ring(null, secret, '{not json'), 403);
  assert.ok([413, 'closed'].includes(await t.ring({ room: 'one', r: 1, k: 't', pad: 'x'.repeat(2000) }).catch(() => 'closed')));
  assert.equal((await fetch(`${t.base}/ring`)).status, 404);
  await wait(80);
  assert.deepEqual(a.rings, []);
  assert.throws(() => readRing('{}', undefined, secret));
  await t.stop();
});

test('a burst becomes a few rings, keeps the newest number and the urgent kind', async () => {
  const t = await start();
  const a = await t.open({ room: 'one' });
  for (let r = 1; r <= 30; r++) await t.ring({ room: 'one', r, k: r === 12 ? 't' : 's' });
  await wait(900);
  assert.ok(a.rings.length >= 2 && a.rings.length <= 5, String(a.rings.length));
  assert.equal(Math.max(...a.rings.map((x) => x.r)), 30);
  assert.ok(a.rings.some((x) => x.k === 't'));
  await t.stop();
});

test('wrong site or bad lesson code cannot listen', async () => {
  const t = await start();
  for (const auth of [{}, { room: '../x' }, { room: 5 }, { room: 'a'.repeat(65) }]) assert.equal(typeof await t.open(auth), 'string');
  assert.equal(typeof await t.open({ room: 'one' }, 'https://evil.example'), 'string');
  assert.ok(MAX_IP >= 300, '교실 하나가 같은 주소를 쓴다');
  await t.stop();
});

test('100 students hear a slide change quickly', async () => {
  const t = await start();
  const all = await Promise.all(Array.from({ length: 100 }, () => t.open({ room: 'big' })));
  const at = performance.now();
  await t.ring({ room: 'big', r: 2, k: 't' });
  while (all.some((s) => !s.rings.length) && performance.now() - at < 3000) await wait(5);
  assert.ok(all.every((s) => s.rings.length === 1));
  assert.ok(performance.now() - at < 1000);
  await t.stop();
});
