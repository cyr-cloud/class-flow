import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {imageUploadedAt, lastUsed, retentionReport} from '../lib/live/retention.ts';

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
  const store = mem({'session:new': session(2), 'backup:new:1': 'x', 'backup:new:2': 'x', [`img:${img(now - DAY, 'ffffffff')}`]: 'x'});
  const spy = {...store, async get(k) { read.push(k); return store.get(k); }};
  assert.equal((await retentionReport(spy, now)).expiredSessions, 0);
  assert.deepEqual(read, ['session:new']);
  await assert.rejects(retentionReport(store, now, 365, -1), /오래 걸려요/);
});

test('this step contains no deletion code', () => {
  for (const f of ['../lib/live/retention.ts', '../app/admin/retention/page.tsx']) {
    const s = readFileSync(new URL(f, import.meta.url), 'utf8').replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(s, /["'](DEL|UNLINK)["']|\.delete\(|\.remove\(|unlink|compareAndSet|\bdel\(/, f);
  }
});
