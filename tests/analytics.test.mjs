import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanParams, STAT_EVENTS } from '../lib/analytics.ts';

// STAT-01 단계별 지표: 개인정보를 보내지 않는다
test('지표 값은 짧은 숫자·참거짓·정해 둔 낱말만 남긴다', () => {
  assert.deepEqual(cleanParams({ step: 3, plan: 25, done: true, kind: 'egg' }), { step: 3, plan: 25, done: true, kind: 'egg' });
  const bad = cleanParams({ email: 'a@b.com', name: '유코', code: 'ABC 123', note: 'x'.repeat(40), big: 1e9, Bad: 1 });
  assert.deepEqual(bad, {});
});

test('단계 이름은 STAT-01 순서대로 정해져 있다', () => {
  assert.deepEqual(STAT_EVENTS, ['sign_up', 'egg_open', 'character_pick', 'village_enter', 'guide_step', 'guide_done', 'focus_start', 'focus_end', 'class_join', 'result_upload', 'login_view', 'login_click', 'login_escape', 'login_email_sent', 'app_add', 'app_open', 'login_done']);
});

test('track을 부르는 곳은 정해 둔 이름만 쓰고 이메일·닉네임·코드를 넘기지 않는다', async () => {
  const { execSync } = await import('node:child_process');
  const out = execSync('git grep -n "track\\(Once\\)\\?(\\"" -- app components lib', { cwd: new URL('..', import.meta.url), encoding: 'utf8' });
  const lines = out.trim().split('\n').filter((l) => !l.startsWith('lib/analytics.ts'));
  assert.ok(lines.length >= 8, `호출이 너무 적어요: ${lines.length}`);
  for (const l of lines) {
    const name = l.match(/track(?:Once)?\("([a-z_]+)"/)?.[1];
    assert.ok(STAT_EVENTS.includes(name), l);
    assert.doesNotMatch(l, /email|nickname|display_name|code|name:/i, l);
  }
  // 처리방침에 방문 통계가 적혀 있다
  assert.match(readFileSync(new URL('../app/(legal)/privacy/page.tsx', import.meta.url), 'utf8'), /Google 애널리틱스/);
});
