import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import manifest from '../app/manifest.ts';
import { cardPath, INSTALL_STEPS, installWay } from '../lib/pwa/way.ts';

const IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ';
test('기기마다 알맞은 추가 방법을 고른다', () => {
  for (const [ua, way, touch] of [
    [IOS + 'Version/18.0 Mobile/15E148 Safari/604.1', 'ios-safari'], [IOS + 'CriOS/140.0 Mobile/15E148 Safari/604.1', 'ios-other'], [IOS + 'Mobile/15E148 KAKAOTALK 11.0', 'inapp'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', 'ios-safari', 5], ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15', 'desktop'],
    ['Mozilla/5.0 (Linux; Android 15; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36', 'android'], ['Mozilla/5.0 (Linux; Android 15; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0 Mobile Safari/537.36', 'samsung'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36', 'desktop'],
  ]) { assert.equal(installWay(ua, touch ?? 0), way, ua); assert.equal(INSTALL_STEPS[way].length, 3); }
});
test('수업 · 마을 · 로그인 화면에는 안내 카드를 띄우지 않는다', () => {
  for (const p of ['/', '/me', '/practice', '/courses']) assert.ok(cardPath(p));
  for (const p of ['/space', '/student/abc', '/teacher/abc', '/login', '/practice/bank/sql', '/me/nickname']) assert.ok(!cardPath(p), p);
});
test('앱 정보의 아이콘이 있고, 꽉 찬 아이콘도 하나 있다', () => {
  const m = manifest(); assert.equal(m.display, 'standalone'); assert.equal(m.start_url, '/');
  for (const i of m.icons) assert.ok(existsSync('public' + i.src), i.src);
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
});
