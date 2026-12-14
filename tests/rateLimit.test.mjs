import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import ts from 'typescript';

// 파일 저장소를 실제로 쓰지 않게 storage만 메모리로 바꿔 끼운다
const require = createRequire(import.meta.url);
function load(env = {}, fetchImpl) {
  const docs = new Map();
  const kv = () => ({
    async get(k) { return docs.get(k) ?? null; },
    async compareAndSet(k, prev, next) { if ((docs.get(k) ?? null) !== prev) return false; docs.set(k, next); return true; },
  });
  const code = ts.transpileModule(readFileSync(new URL('../lib/rateLimit.ts', import.meta.url), 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022}}).outputText;
  const exports = {};
  new Function('exports', 'require', 'process', 'fetch', code)(exports, (n) => n.startsWith('./live') ? {kv} : require(n), {env}, fetchImpl);
  return {...exports, docs};
}
const req = (headers = {}, url = 'http://localhost:3000/api/image') => new Request(url, {method: 'POST', headers});

test('same-origin check: production, 127.0.0.1 dev, and rejections', () => {
  const {rejectCrossSite} = load();
  const at = 'https://class.example/api/x';
  assert.equal(rejectCrossSite(req({origin: 'https://class.example', host: 'class.example'}, at)), null);
  assert.equal(rejectCrossSite(req({origin: 'http://127.0.0.1:3000', host: '127.0.0.1:3000'})), null);
  for (const origin of [undefined, 'null', 'https://evil.example', 'http://class.example', 'https://class.example.evil'])
    assert.equal(rejectCrossSite(req({...(origin ? {origin} : {}), host: 'class.example'}, at))?.status, 403, String(origin));
});

test('client IP prefers x-real-ip, then the first forwarded hop, and groups IPv6 by /64', () => {
  const {clientIp} = load();
  assert.equal(clientIp(req({'x-real-ip': '1.1.1.1', 'x-forwarded-for': '2.2.2.2'})), '1.1.1.1');
  assert.equal(clientIp(req({'x-forwarded-for': '2.2.2.2, 3.3.3.3'})), '2.2.2.2');
  assert.equal(clientIp(req()), 'unknown');
  assert.equal(clientIp(req({'x-real-ip': '2001:db8:0:1::a'})), clientIp(req({'x-real-ip': '2001:0db8:0:1:ffff:2:3:4'})));
  assert.notEqual(clientIp(req({'x-real-ip': '2001:db8:0:1::a'})), clientIp(req({'x-real-ip': '2001:db8:0:2::a'})));
  assert.equal(clientIp(req({'x-real-ip': '::ffff:9.9.9.9'})), '9.9.9.9');
});

test('per-IP limit blocks over the limit, separates IPs, resets and stores no raw IP', async () => {
  const {limitPerHour, docs} = load();
  const a = req({'x-real-ip': '1.2.3.4'}), b = req({'x-real-ip': '5.6.7.8'});
  const now = 3_600_000 * 1000;
  for (let i = 0; i < 2; i++) assert.equal(await limitPerHour(a, 'image', 'X', 2, {now}), null);
  const blocked = await limitPerHour(a, 'image', 'X', 2, {now});
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get('retry-after'), '3600');
  assert.equal(await limitPerHour(b, 'image', 'X', 2, {now}), null);
  assert.equal(docs.get('ratelimit:local').includes('1.2.3.4'), false);
  assert.equal(await limitPerHour(a, 'image', 'X', 2, {now: now + 3_600_000}), null);
  assert.equal(Object.keys(JSON.parse(docs.get('ratelimit:local'))).length, 1, 'expired keys are dropped');
});

test('concurrent hits are all counted', async () => {
  const {limitPerHour} = load();
  const results = await Promise.all(Array.from({length: 12}, () => limitPerHour(req(), 'x', 'X', 5, {now: 0})));
  assert.equal(results.filter(r => r === null).length, 5);
});

test('AI daily cap is shared across endpoints and IPs, env overrides defaults', async () => {
  const {limitAi} = load({AI_DAILY_CAP: '2', AI_RATE_PER_HOUR: 'abc'});
  const hit = (ip, name) => limitAi(req({'x-real-ip': ip}), name, 60, {now: 0});
  assert.equal(await hit('1.1.1.1', 'extract-quiz'), null);
  assert.equal(await hit('2.2.2.2', 'import-quiz'), null);
  assert.equal((await hit('3.3.3.3', 'lab-feedback')).status, 429);
});

test('one teacher can make dozens of quizzes in an hour', async () => {
  const {limitAi} = load();
  for (let i = 0; i < 60; i++) assert.equal(await limitAi(req(), 'extract-quiz', 60, {now: 0}), null);
});

test('storage errors: open locally, closed with 503 in production', async () => {
  const {limitPerHour} = load();
  const counter = {async hit() { throw new Error('down'); }};
  assert.equal(await limitPerHour(req(), 'x', 'X', 5, {counter, production: false}), null);
  assert.equal((await limitPerHour(req(), 'x', 'X', 5, {counter, production: true})).status, 503);
});

test('Upstash: one atomic EVAL with an expiry, and an error reply fails closed', async () => {
  const env = {UPSTASH_REDIS_REST_URL: 'https://kv.example/', UPSTASH_REDIS_REST_TOKEN: 'secret', VERCEL: '1'};
  const calls = [];
  const ok = load(env, async (url, init) => { calls.push([url, JSON.parse(init.body)]); return Response.json({result: 1}); });
  assert.equal(await ok.limitPerHour(req({'x-real-ip': '1.2.3.4'}), 'image', 'X', 5, {now: 0}), null);
  const [url, [cmd, script, count, key, ttl]] = calls[0];
  assert.equal(url, 'https://kv.example');
  assert.equal(cmd, 'EVAL');
  assert.match(script, /PEXPIRE/);
  assert.equal(count, '1');
  assert.match(key, /^ratelimit:image:[0-9a-f]{32}:0$/);
  assert.equal(ttl, '3600000');
  const bad = load(env, async () => Response.json({error: 'ERR'}, {status: 400}));
  assert.equal((await bad.limitPerHour(req(), 'x', 'X', 5)).status, 503);
});

// SEC-02 ③ (2026-12-14): 그림 올리기의 수업별·전체 한도. IP가 달라도 같은 이름이면 같이 센다
test('limitShared counts by name regardless of IP and separates names', async () => {
  const {limitShared} = load({IMAGE_SESSION_PER_HOUR: '2'});
  const now = Date.UTC(2026, 11, 14, 3);
  assert.equal(await limitShared('image-aaaa1111', 'hour', 'IMAGE_SESSION_PER_HOUR', 400, {now}), null);
  assert.equal(await limitShared('image-aaaa1111', 'hour', 'IMAGE_SESSION_PER_HOUR', 400, {now}), null);
  assert.equal((await limitShared('image-aaaa1111', 'hour', 'IMAGE_SESSION_PER_HOUR', 400, {now}))?.status, 429);
  assert.equal(await limitShared('image-bbbb2222', 'hour', 'IMAGE_SESSION_PER_HOUR', 400, {now}), null);
  assert.equal(await limitShared('image-aaaa1111', 'hour', 'IMAGE_SESSION_PER_HOUR', 400, {now: now + 60 * 60 * 1000}), null);
});
