import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {imageUploadedAt, lastUsed, recentPurges, retentionPurge, retentionReport} from '../lib/live/retention.ts';

const DAY = 86400000, now = Date.UTC(2027, 11, 1);
const img = (at, tail) => at.toString(36) + tail;
const mem = (data) => ({
  async get(k) { return data[k] ?? null; },
  async keys(p) { return Object.keys(data).filter((k) => k.startsWith(p)); },
});
const session = (daysAgo, extra = {}) => JSON.stringify({session: {updatedAt: now - daysAgo * DAY}, deck: null, posts: [], ...extra});

test('counts only classes unused for more than a year and never unknown dates', async () => {
  const r = await retentionReport(mem({
    'session:old': session(366), 'session:edge': session(365), 'session:new': session(1),
    'session:zero': JSON.stringify({session: {updatedAt: 0}}), 'session:broken': 'not json',
    'session:future': JSON.stringify({session: {updatedAt: now + 10 * DAY}}),
    'backup:old:3': '{}', 'backup:old:9': '{}', 'backup:new:1': '{}', 'backup-index:old': '[]',
  }), now);
  assert.equal(r.sessions, 6);
  assert.equal(r.expiredSessions, 1);
  assert.equal(r.unknownSessions, 3);
  assert.equal(r.expiredBackups, 2);
});

test('a recent deck change keeps an old class', () => {
  assert.equal(lastUsed({session: {updatedAt: now - 500 * DAY}, deck: {updatedAt: now - 2 * DAY}}, now), now - 2 * DAY);
  assert.equal(lastUsed(null, now), null);
});

test('files shared with kept classes or their backups are not counted as removable', async () => {
  const a = img(now - 500 * DAY, 'aaaaaaaa'), b = img(now - 500 * DAY, 'bbbbbbbb'), c = img(now - 500 * DAY, 'cccccccc'), lost = img(now - 500 * DAY, 'dddddddd'), fresh = img(now - DAY, 'eeeeeeee');
  const pdf = (n) => `https://x.public.blob.vercel-storage.com/decks/old/${n}.pdf`;
  const r = await retentionReport(mem({
    'session:old': session(400, {posts: [{imageUrl: `/api/image/${a}`}, {imageUrl: `/api/image/${b}`}, {imageUrl: `/api/image/${c}`}], pdfs: [pdf('1'), pdf('2')]}),
    'session:new': session(3, {posts: [{imageUrl: `/api/image/${b}`}], pdfs: [pdf('2')]}),
    'backup:new:1': JSON.stringify({x: `/api/image/${c}`}),
    [`img:${a}`]: 'x', [`img:${b}`]: 'x', [`img:${c}`]: 'x', [`img:${lost}`]: 'x', [`img:${fresh}`]: 'x',
  }), now);
  assert.equal(r.expiredImages, 1);
  assert.equal(r.sharedImages, 2);
  assert.equal(r.expiredPdfs, 1);
  assert.equal(r.orphanImages, 1);
});

test('image ids carry their upload time', () => {
  assert.equal(imageUploadedAt(img(now, 'zzzzzzzz')), now);
  assert.equal(imageUploadedAt('0'), null);
});

test('backups are not read when nothing has expired, and a slow store fails instead of giving half numbers', async () => {
  const read = [];
  const store0 = mem({'session:new': session(2), 'backup:new:1': 'x', 'backup:new:2': 'x', [`img:${img(now - DAY, 'ffffffff')}`]: 'x'});
  const spy = {...store0, async get(k) { read.push(k); return store0.get(k); }};
  assert.equal((await retentionReport(spy, now)).expiredSessions, 0);
  assert.deepEqual(read, ['session:new']);
  await assert.rejects(retentionReport(store0, now, 365, -1), /오래 걸려요/);
});

test('the admin count page itself never deletes, only the cron does', () => {
  for (const f of ['../app/admin/retention/page.tsx']) {
    const s = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(s, /["'](DEL|UNLINK)["']|\.delete\(|\.remove\(|unlink|compareAndSet|\bdel\(/, f);
  }
});

// ── LEGAL-10b 지우기 ──
const store = (data) => ({
  ...mem(data),
  async compareAndSet(k, prev, next) { if ((data[k] ?? null) !== prev) return false; data[k] = next; return true; },
  async del(keys) { keys.forEach((k) => delete data[k]); },
});
const blob = (urls) => {
  const gone = [];
  return {gone, async list(prefix) { return urls.filter((u) => u.includes(`/${prefix}`)); }, async del(x) { gone.push(...x); }};
};

test('purge removes an expired class with its backups and its own files, keeping shared ones and a list first', async () => {
  const a = img(now - 500 * DAY, 'aaaaaaaa'), b = img(now - 500 * DAY, 'bbbbbbbb'), lost = img(now - 500 * DAY, 'dddddddd');
  const pdf = (s, n) => `https://x.public.blob.vercel-storage.com/decks/${s}/${n}.pdf`;
  const data = {
    'session:old': session(400, {posts: [{imageUrl: `/api/image/${a}`}, {imageUrl: `/api/image/${b}`}], pdf: pdf('old', '1')}),
    'session:new': session(3, {posts: [{imageUrl: `/api/image/${b}`}], copied: pdf('old', 'conv')}),
    'backup:old:1': JSON.stringify({x: 1}), 'backup-index:old': '[]', 'backup:new:1': '{}',
    [`img:${a}`]: 'x', [`img:${b}`]: 'x', [`img:${lost}`]: 'x',
  };
  const files = blob([pdf('old', '1'), pdf('old', '2'), pdf('old', 'conv'), pdf('new', '9')]);
  const forgot = [];
  const log = await retentionPurge(store(data), {now, files, conversions: {
    async files(ids) { return ids.includes('old') ? ['ppt-sources/j.bin', 'decks/old/conv.pdf'] : []; },
    async forget(ids) { forgot.push(...ids); return 1; },
  }});
  assert.deepEqual(log.sessions.map((s) => s.id), ['old']);
  assert.equal(data['session:old'], undefined);
  assert.equal(data['backup:old:1'], undefined);
  assert.equal(data['backup-index:old'], undefined);
  assert.equal(data[`img:${a}`], undefined);
  assert.equal(data[`img:${lost}`], undefined); // 어디에도 없는 1년 지난 이미지
  assert.equal(data[`img:${b}`], 'x'); // 남는 수업도 쓴다
  assert.ok(data['session:new'] && data['backup:new:1']);
  assert.deepEqual(files.gone.sort(), [pdf('old', '1'), pdf('old', '2'), 'ppt-sources/j.bin'].sort()); // conv는 남는 수업이 쓴다
  assert.deepEqual(forgot, ['old']);
  const saved = Object.keys(data).filter((k) => k.startsWith('retention:log:'));
  assert.equal(saved.length, 1);
  assert.deepEqual(JSON.parse(data[saved[0]]).sessions.map((s) => s.id), ['old']);
  assert.equal((await recentPurges(store(data)))[0].sessions[0].id, 'old');
});

test('purge keeps to the daily limit, oldest first, never goes below a year and stops without a file store', async () => {
  const data = {'session:a': session(500), 'session:b': session(400), 'session:c': session(380), 'session:d': session(200)};
  const log = await retentionPurge(store(data), {now, limit: 2, days: 30});
  assert.deepEqual(log.sessions.map((s) => s.id), ['a', 'b']);
  assert.equal(log.left, 1);
  assert.ok(data['session:c'] && data['session:d']);
  const withPdf = {'session:x': session(400, {pdf: 'https://x.public.blob.vercel-storage.com/decks/x/1.pdf'})};
  await assert.rejects(retentionPurge(store(withPdf), {now}), /Blob/);
  assert.ok(withPdf['session:x']);
});

test('a class reopened right before deletion is kept', async () => {
  const data = {'session:old': session(400)};
  const s = store(data);
  let reads = 0;
  const racing = {...s, async get(k) { if (k === 'session:old' && ++reads === 2) data[k] = session(0); return s.get(k); }};
  const log = await retentionPurge(racing, {now});
  assert.equal(log.sessions.length, 0);
  assert.ok(data['session:old']);
});
