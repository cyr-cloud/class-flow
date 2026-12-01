import test from 'node:test';
import assert from 'node:assert/strict';
import { afterSignupPath, showEggHint } from '../lib/profile/firstStep.ts';

test('첫 화면에서 가입하면 마이페이지로, 강의나 수업에서 왔으면 보던 곳으로', () => {
  assert.equal(afterSignupPath('/'), '/me');
  for (const p of ['/me', '/student/abc', '/courses/dopamine-python/03/new', '/?join=1']) assert.equal(afterSignupPath(p), p);
});

test('알 안내 말풍선은 수업·마이페이지·마을에서는 띄우지 않는다', () => {
  for (const p of ['/', '/courses', '/courses/dopamine-python/03', '/menu', '/terms']) assert.equal(showEggHint(p), true, p);
  for (const p of ['/student/abc', '/teacher/abc', '/me', '/me/characters', '/space', '/login', '/admin/game']) assert.equal(showEggHint(p), false, p);
});
