import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {noticeList, activeBanner, isExternal} from '../lib/notices/model.ts';

const row = (key, created_at, read_at = null) => ({key, created_at, read_at});
const dec = new Date('2026-12-10T00:00:00+09:00');

test('welcome is the first notice (bottom), newer ones come above it', () => {
  const list = noticeList([row('welcome', '2026-12-09T00:00:00Z'), row('xmas2026', '2026-12-09T00:00:00Z')], dec);
  assert.deepEqual(list.map((n) => n.key), ['xmas2026', 'event-yearend2026', 'event-xmas2026', 'welcome']);
  assert.equal(list.at(-1).title + ' ' + list.at(-1).body, '가입을 축하드립니다! 도파민 터지는 수업, 함께 해볼까요?');
  assert.deepEqual(list.map((n) => n.letter), [true, false, false, false]);
});

test('events show only in their period and keep their read mark', () => {
  const keys = (at) => noticeList([], new Date(at)).map((n) => n.key);
  assert.deepEqual(keys('2026-11-30T23:59:59+09:00'), []);
  assert.deepEqual(keys('2026-12-01T00:00:00+09:00'), ['event-xmas2026']);
  assert.deepEqual(keys('2027-01-01T00:00:00+09:00'), ['event-sheep2027']);
  assert.deepEqual(keys('2027-02-01T00:00:00+09:00'), []);
  assert.equal(noticeList([row('event-xmas2026', '2026-12-02', '2026-12-02')], dec).find((n) => n.key === 'event-xmas2026').read, true);
  assert.deepEqual(noticeList([row('unknown', '2026-12-02')], dec).map((n) => n.key), ['event-yearend2026', 'event-xmas2026']);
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

test('명예의 전당 2·3위 쪽지(GAME-126): 순위와 발자국 500·300', () => {
  const at = new Date('2027-02-01T00:00:00+09:00');
  const [two] = noticeList([{ key: 'mvp-2026-12-duel-2', created_at: '2027-01-01T00:00:00Z', read_at: null }], at);
  assert.equal(two.title, '12월 ⚔️ 대결왕 2위, 축하해요!');
  assert.match(two.body, /발자국 500개를/);
  const [three] = noticeList([{ key: 'mvp-2026-12-focus-3', created_at: '2027-01-01T00:00:00Z', read_at: null }], at);
  assert.match(three.body, /발자국 300개를/);
  assert.equal(noticeList([{ key: 'mvp-2026-12-focus-4', created_at: '2027-01-01T00:00:00Z', read_at: null }], at).length, 0);
});

test('명탐정과 인기 채널 쪽지(GAL-15): 채널은 500·300·200', () => {
  const at = new Date('2027-02-01T00:00:00+09:00'), one = (key) => noticeList([{ key, created_at: '2027-01-01T00:00:00Z', read_at: null }], at)[0];
  assert.equal(one('mvp-2026-12-case').title, '12월 🗂️ 명탐정 1위, 축하해요!'); assert.match(one('mvp-2026-12-case').body, /발자국 1,000개를/);
  assert.equal(one('mvp-2026-12-channel-3').title, '12월 📺 인기 채널 3위, 축하해요!'); assert.match(one('mvp-2026-12-channel').body, /발자국 500개를/); assert.match(one('mvp-2026-12-channel-3').body, /발자국 200개를/);
});

test('year-end survey banner: shows Dec 4 to Dec 15 (KST) only, then disappears by itself', () => {
  const at = (t) => activeBanner(new Date(t));
  assert.equal(at('2026-12-03T23:59:59+09:00'), null);
  const b = at('2026-12-04T00:00:00+09:00');
  assert.deepEqual(b, { key: 'event-yearend2026', text: '🎄 유코 강사 연말모임에 초대해요!', link: '참석 설문 남기기 →', href: 'https://forms.gle/qLBpeP4T7JhAdsDJ7' });
  assert.equal(at('2026-12-15T23:59:59+09:00')?.key, 'event-yearend2026');
  assert.notEqual(at('2026-12-16T00:00:00+09:00')?.key, 'event-yearend2026');
  assert.deepEqual(noticeList([], new Date('2026-12-16T00:00:00+09:00')).map((n) => n.key), ['event-vote-2026-12', 'event-practice-open', 'event-xmas2026']);
});

test('survey link opens in a new tab; banner is for everyone but stays out of lessons', () => {
  assert.equal(isExternal('https://forms.gle/qLBpeP4T7JhAdsDJ7'), true);
  assert.equal(isExternal('/me'), false);
  const bell = readFileSync(new URL('../components/notices/HeaderBell.tsx', import.meta.url), 'utf8');
  assert.match(bell, /isExternal\(n\.href\)\) window\.open\(n\.href, "_blank", "noopener,noreferrer"\)/);
  const banner = readFileSync(new URL('../components/notices/SiteBanner.tsx', import.meta.url), 'utf8');
  assert.match(banner, /target="_blank"/);
  assert.match(banner, /rel="noopener noreferrer"/);
  assert.match(banner, /teacher\|student/);
  assert.doesNotMatch(banner, /fetch\(|gameApiGuard|useSession/);
  assert.match(readFileSync(new URL('../app/layout.tsx', import.meta.url), 'utf8'), /<AppHeader \/>\s*<SiteBanner \/>/);
});

test('배움 오솔길 공개 알림·배너(NOTI-01): 12월 16일부터 12월 31일까지, 이모지 없이', () => {
  const at = (t) => activeBanner(new Date(t));
  assert.notEqual(at('2026-12-15T23:59:59+09:00')?.key, 'event-practice-open');
  assert.deepEqual(at('2026-12-16T00:00:00+09:00'), { key: 'event-practice-open', text: '배움 오솔길이 열렸어요. 읽고 풀면서 발자국을 모아 보세요', link: '바로 가기 →', href: '/practice' });
  assert.equal(at('2027-01-01T00:00:00+09:00'), null);
  const n = noticeList([], new Date('2026-12-20T00:00:00+09:00')).find((x) => x.key === 'event-practice-open');
  assert.equal(n.href, '/practice');
  assert.equal(n.icon, '');
  assert.doesNotMatch(n.title + n.body, /\p{Extended_Pictographic}/u);
});
