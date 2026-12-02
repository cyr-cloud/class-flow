import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noticeList} from '../lib/notices/model.ts';

const row = (key, created_at, read_at = null) => ({key, created_at, read_at});
const dec = new Date('2026-12-10T00:00:00+09:00');

test('welcome is the first notice (bottom), newer ones come above it', () => {
  const list = noticeList([row('welcome', '2026-12-09T00:00:00Z'), row('xmas2026', '2026-12-09T00:00:00Z')], dec);
  assert.deepEqual(list.map((n) => n.key), ['xmas2026', 'event-xmas2026', 'welcome']);
  assert.equal(list.at(-1).title + ' ' + list.at(-1).body, '가입을 축하드립니다! 도파민 터지는 수업, 함께 해볼까요?');
  assert.deepEqual(list.map((n) => n.letter), [true, false, false]);
});

test('events show only in their period and keep their read mark', () => {
  const keys = (at) => noticeList([], new Date(at)).map((n) => n.key);
  assert.deepEqual(keys('2026-11-30T23:59:59+09:00'), []);
  assert.deepEqual(keys('2026-12-01T00:00:00+09:00'), ['event-xmas2026']);
  assert.deepEqual(keys('2027-01-01T00:00:00+09:00'), []);
  assert.equal(noticeList([row('event-xmas2026', '2026-12-02', '2026-12-02')], dec)[0].read, true);
  assert.deepEqual(noticeList([row('unknown', '2026-12-02')], dec).map((n) => n.key), ['event-xmas2026']);
});

test('notices are read only after the switch check, and the bell stays out of lessons', () => {
  const api = readFileSync(new URL('../app/api/notices/route.ts', import.meta.url), 'utf8');
  assert.equal(api.split('await gameApiGuard()').length, 3);
  assert.ok(api.indexOf('await gameApiGuard()') < api.indexOf("rpc('my_notices')"));
  assert.match(readFileSync(new URL('../components/notices/HeaderBell.tsx', import.meta.url), 'utf8'), /teacher\|student/);
});

test('MVP congratulation letter: month and category from the key, opens the footprint log', () => {
  const [n] = noticeList([{ key: 'mvp-2026-11-catch', created_at: '2026-12-01T00:00:00Z', read_at: null }], new Date('2027-02-01T00:00:00+09:00'));
  assert.equal(n.title, '11월 ✨ 꼬마 AI 사냥꾼 1위, 축하해요!');
  assert.equal(n.href, '/me/footprints');
  assert.equal(noticeList([{ key: 'mvp-2026-11-hack', created_at: '2026-12-01T00:00:00Z', read_at: null }], new Date('2027-02-01T00:00:00+09:00')).length, 0);
});
