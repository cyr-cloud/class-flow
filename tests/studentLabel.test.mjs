import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// 강사 인증이 없는 회원은 헤더 윗줄에 전환 대신 눌리지 않는 「학생용 화면」 꼬리표(2026-12-16)
test('강사 아닌 로그인 회원에게 학생용 화면 꼬리표, 강사에게는 전환', () => {
  const src = readFileSync(new URL('../components/AppHeader.tsx', import.meta.url), 'utf8');
  assert.match(src, /\{canTeach && <div role="group" aria-label="강사와 학생 화면 전환"/);
  assert.match(src, /\{!canTeach && status\?\.signedIn && <span [^>]*>학생용 화면<\/span>\}/);
});
