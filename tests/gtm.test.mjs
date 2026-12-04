import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// GTM 아이디 검사(GoogleTagManager.tsx의 gtmId와 같은 규칙). 잘못된 값이면 스크립트를 넣지 않는다.
const src = readFileSync(new URL('../components/analytics/GoogleTagManager.tsx', import.meta.url), 'utf8');
const rule = new RegExp(src.match(/\/(\^GTM-[^/]+)\//)[1]);

test('GTM 아이디는 GTM-로 시작하는 값만 받는다', () => {
  assert.ok(rule.test('GTM-ABC1234'));
  for (const bad of ['', 'G-ABC1234', 'GTM-', "GTM-AB');alert(1)//", 'gtm-abc1234']) assert.ok(!rule.test(bad), bad);
});

test('기본 GTM 아이디(유니크코딩 컨테이너)가 있고, 운영 주소에서만 불러온다', () => {
  const id = src.match(/GTM_DEFAULT = "([^"]+)"/)[1];
  assert.ok(rule.test(id), id);
  assert.match(src, /PROD_HOST = "class\.yuniq-coding\.shop"/);
  assert.match(src, /if\(location\.hostname==='\$\{PROD_HOST\}'\)/);
});

test('처리방침에 방문 통계(Google 애널리틱스)와 거부 방법이 적혀 있다', () => {
  const p = readFileSync(new URL('../app/(legal)/privacy/page.tsx', import.meta.url), 'utf8');
  assert.match(p, /Google 애널리틱스/);
  assert.match(p, /gaoptout/);
  assert.doesNotMatch(p, /분석 도구를 붙이게 되면/);
});
