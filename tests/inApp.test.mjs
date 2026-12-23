import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectInApp, externalOpenUrl } from '../lib/auth/inApp.ts';

// AUTH-07a 앱 안 브라우저 알아보기 (실제 User-Agent 모양)
const UA = {
  kakaoAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-S921N Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.135 Mobile Safari/537.36;KAKAOTALK 2610420',
  kakaoIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 KAKAOTALK 10.9.0',
  instaIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 356.0.0.0 (iPhone15,2; iOS 18_1; ko_KR)',
  threadsAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 Barcelona 360.0.0.0',
  webviewAndroid: 'Mozilla/5.0 (Linux; Android 13; SM-A536N; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36',
  iosWebview: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
  chromeAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  safariIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  chromeIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/26.0 Chrome/122.0.0.0 Mobile Safari/537.36',
  desktop: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
};

test('앱 안 브라우저를 알아본다', () => {
  assert.deepEqual(detectInApp(UA.kakaoAndroid), { inApp: true, os: 'android', app: 'kakao' });
  assert.deepEqual(detectInApp(UA.kakaoIos), { inApp: true, os: 'ios', app: 'kakao' });
  assert.deepEqual(detectInApp(UA.instaIos), { inApp: true, os: 'ios', app: 'instagram' });
  assert.deepEqual(detectInApp(UA.threadsAndroid), { inApp: true, os: 'android', app: 'threads' });
  assert.deepEqual(detectInApp(UA.webviewAndroid), { inApp: true, os: 'android', app: 'webview' });
  assert.deepEqual(detectInApp(UA.iosWebview), { inApp: true, os: 'ios', app: 'webview' });
});

test('보통 브라우저는 앱 안으로 보지 않는다', () => {
  for (const k of ['chromeAndroid', 'safariIos', 'chromeIos', 'samsung', 'desktop']) assert.equal(detectInApp(UA[k]).inApp, false, k);
  assert.equal(detectInApp(null).inApp, false);
  assert.equal(detectInApp('').inApp, false);
});

test('밖으로 여는 주소: 카톡은 openExternal, 안드로이드는 크롬 intent, 아이폰 다른 앱은 없음', () => {
  const url = 'https://class.yuniq-coding.shop/login?next=%2Fspace';
  assert.equal(externalOpenUrl(detectInApp(UA.kakaoIos), url), 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url));
  assert.equal(externalOpenUrl(detectInApp(UA.kakaoAndroid), url), 'kakaotalk://web/openExternal?url=' + encodeURIComponent(url));
  const intent = externalOpenUrl(detectInApp(UA.threadsAndroid), url);
  assert.equal(intent, 'intent://class.yuniq-coding.shop/login?next=%2Fspace#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(url) + ';end');
  assert.equal(externalOpenUrl(detectInApp(UA.instaIos), url), null);
  assert.equal(externalOpenUrl(detectInApp(UA.desktop), url), null);
  assert.equal(externalOpenUrl(detectInApp(UA.kakaoIos), 'javascript:alert(1)'), null);
});
