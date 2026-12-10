// CLS-75 과정별 운영자 주고 빼기: 메일 정리, DB 응답 → 문구, 목록 행 정리, 호출하는 DB 함수 이름·인자
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addOperator, listOperators, normalizeEmail, operatorResult, removeOperator, toOperators } from '../lib/course/operators.ts';

test('메일은 앞뒤 공백을 지우고 소문자로, 모양이 틀리면 null', () => {
  assert.equal(normalizeEmail('  Ops@Example.COM '), 'ops@example.com');
  for (const bad of ['', 'ops', 'ops@', '@example.com', 'a b@example.com', 'ops@example', null, undefined, 3, `${'a'.repeat(250)}@x.com`]) {
    assert.equal(normalizeEmail(bad), null, String(bad));
  }
});

test('DB 응답을 그대로 문구로, 가입 안 한 메일은 「가입한 뒤 다시 추가」 안내', () => {
  assert.deepEqual(operatorResult({ ok: true, status: 'added', message: '운영자로 추가했어요.' }), { ok: true, message: '운영자로 추가했어요.' });
  const miss = operatorResult({ ok: false, status: 'not_found', message: '이 메일로 가입한 계정이 없어요. ClassFlow에 이 메일로 가입한 뒤 다시 추가해 주세요.' });
  assert.equal(miss.ok, false);
  assert.match(miss.message, /가입한 뒤 다시 추가/);
  assert.equal(operatorResult(null).ok, false);
  assert.equal(operatorResult({ ok: true }).ok, false, '문구 없는 응답은 실패로');
});

test('목록 행: 이름 없으면 null, 모양 틀린 행은 버림', () => {
  assert.deepEqual(toOperators([
    { user_id: 'u1', nickname: '운영', email: 'a@x.com', added_at: '2026-12-10T00:00:00Z' },
    { user_id: 'u2', nickname: '', email: 'b@x.com', added_at: null },
    { user_id: 3, email: 'c@x.com' },
  ]), [
    { userId: 'u1', nickname: '운영', email: 'a@x.com', addedAt: '2026-12-10T00:00:00Z' },
    { userId: 'u2', nickname: null, email: 'b@x.com', addedAt: '' },
  ]);
  assert.deepEqual(toOperators(null), []);
});

function fakeClient(reply) {
  const calls = [];
  return { calls, rpc: async (name, args) => { calls.push([name, args]); return reply; } };
}

test('DB 함수 이름·인자, 권한 오류는 관리자 안내', async () => {
  const c1 = fakeClient({ data: { ok: true, message: '운영자로 추가했어요.' }, error: null });
  assert.deepEqual(await addOperator(c1, 'course', 'ops@example.com'), { ok: true, message: '운영자로 추가했어요.' });
  assert.deepEqual(c1.calls, [['admin_add_course_operator', { p_course: 'course', p_email: 'ops@example.com' }]]);

  const c2 = fakeClient({ data: null, error: { code: '42501' } });
  assert.deepEqual(await removeOperator(c2, 'course', 'user'), { ok: false, message: '관리자만 할 수 있어요.' });
  assert.deepEqual(c2.calls, [['admin_remove_course_operator', { p_course: 'course', p_user: 'user' }]]);

  const c3 = fakeClient({ data: null, error: { code: '42501' } });
  assert.deepEqual(await listOperators(c3, 'course'), []);
  assert.deepEqual(c3.calls, [['admin_course_operators', { p_course: 'course' }]]);
});
