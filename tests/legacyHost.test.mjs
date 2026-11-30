import test from 'node:test';
import assert from 'node:assert/strict';
import { canonicalLoginUrl, LEGACY_HOST } from '../lib/auth/legacyHost.ts';

const SITE = 'https://class.yuniq-coding.shop';

test('옛 주소의 로그인은 next를 유지한 채 새 주소로 간다', () => {
  assert.equal(canonicalLoginUrl(LEGACY_HOST, '/login?next=%2Fcourses', SITE), `${SITE}/login?next=%2Fcourses`);
});

test('새 주소·미리보기·로컬은 옮기지 않는다', () => {
  for (const host of ['class.yuniq-coding.shop', 'class-flow-abc-yuco.vercel.app', 'localhost:3311', null])
    assert.equal(canonicalLoginUrl(host, '/login', SITE), null);
});

test('사이트 주소가 옛 주소로 설정돼 있으면 무한 이동하지 않는다', () => {
  assert.equal(canonicalLoginUrl(LEGACY_HOST, '/login', `https://${LEGACY_HOST}`), null);
});

test('강사 수업 화면에서 온 로그인은 next를 뺀다', () => {
  assert.equal(canonicalLoginUrl(LEGACY_HOST, '/login?next=%2Fteacher%2Fabc', SITE), `${SITE}/login`);
});
