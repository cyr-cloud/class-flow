import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';

test('로그인 화면에 처음 온 브라우저는 세 장짜리 소개를 먼저 본다', () => {
  const login = readFileSync(new URL('../app/login/page.tsx', import.meta.url), 'utf8');
  assert.match(login, /<WelcomeIntro skip=\{/);
  // AUTH-07d: 마을 배너로 온 사람(next=/space)과 앱 안 브라우저는 소개를 건너뛴다
  assert.match(login, /next === '\/space'/);
  const intro = readFileSync(new URL('../components/auth/WelcomeIntro.tsx', import.meta.url), 'utf8');
  // 한 번 보거나 건너뛰면 다시 안 뜬다. 서버 그림은 로그인 화면(소개 없음)
  assert.match(intro, /localStorage\.setItem\(WELCOME_KEY, "1"\)/);
  assert.match(intro, /server: \(\) => true/);
  assert.equal((intro.match(/title: "/g) ?? []).length, 3);
  assert.match(intro, /건너뛰기/);
  for (const f of ["egg", "c1", "c2", "c3"]) assert.ok(existsSync(new URL(`../public/home/welcome-${f}.webp`, import.meta.url)));
});
