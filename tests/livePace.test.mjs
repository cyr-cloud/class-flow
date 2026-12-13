import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDLE_WAIT, MAX_WAIT, MIN_WAIT, pollWait, ringWait} from '../lib/live/pace.ts';

test('without rings the screen keeps asking as before', () => {
  assert.equal(pollWait({ring: false, changed: true, last: 2000}), MIN_WAIT);
  assert.equal(pollWait({ring: false, changed: false, last: 700}), 1400);
  assert.equal(pollWait({ring: false, changed: false, last: 1400}), MAX_WAIT);
  assert.equal(pollWait({ring: false, changed: false, last: IDLE_WAIT}), MAX_WAIT);
  assert.equal(pollWait({ring: true, changed: true, last: 700}), IDLE_WAIT);
});

test('a slide change is fetched at once, other students answers wait a little', () => {
  for (const x of [0, 0.5, 1]) {
    assert.ok(ringWait('t', false, 5000, x) <= 250);
    assert.ok(ringWait('s', false, 0, x) >= 3000 && ringWait('s', false, 0, x) <= 4000);
    assert.ok(ringWait('s', true, 0, x) <= 1000);
    // 이모지 반응은 5초만 살아 있다
    assert.ok(ringWait('s', false, 0, x) + 300 + 600 < 5000);
  }
});

// OPS-08 (2026-12-13) 열어 둔 탭이 Upstash 월 한도를 다 썼다
test('errors back off instead of knocking every two seconds', async () => {
  const {errorWait, ERROR_MAX} = await import('../lib/live/pace.ts');
  assert.deepEqual([1, 2, 3, 4, 5, 6, 50].map(errorWait), [2000, 4000, 8000, 16000, 32000, ERROR_MAX, ERROR_MAX]);
});

test('a hidden or long-quiet screen asks slowly, a live one is untouched', async () => {
  const {restWait, QUIET_AFTER, QUIET_WAIT, SLEEP_AFTER, SLEEP_WAIT, HIDDEN_STUDENT_WAIT, HIDDEN_TEACHER_WAIT} = await import('../lib/live/pace.ts');
  const live = {hidden: false, teacher: false, ring: false, quietFor: 60000};
  assert.equal(restWait(MIN_WAIT, live), MIN_WAIT);
  assert.equal(restWait(IDLE_WAIT, {...live, ring: true}), IDLE_WAIT);
  assert.equal(restWait(MAX_WAIT, {...live, quietFor: QUIET_AFTER}), QUIET_WAIT);
  assert.equal(restWait(IDLE_WAIT, {...live, ring: true, quietFor: QUIET_AFTER}), SLEEP_WAIT);
  assert.equal(restWait(MAX_WAIT, {...live, quietFor: SLEEP_AFTER}), SLEEP_WAIT);
  assert.equal(restWait(MAX_WAIT, {...live, hidden: true}), HIDDEN_STUDENT_WAIT);
  assert.equal(restWait(MAX_WAIT, {...live, hidden: true, teacher: true}), HIDDEN_TEACHER_WAIT);
  // 늘리기만 한다 — 오류로 이미 길게 기다리는 중이면 그대로
  assert.equal(restWait(HIDDEN_STUDENT_WAIT * 2, {...live, hidden: true}), HIDDEN_STUDENT_WAIT * 2);
  // 한 달 내내 열어 둔 탭 하나: 예전 2초(129만 번) → 끝난 수업 1분(4만 3천 번)
  assert.ok(30 * 86400000 / SLEEP_WAIT < 50000);
});
