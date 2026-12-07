import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trainAnswerKey, restoreTrainAnswer, readTrainAnswer, saveTrainAnswer, clearTrainDraft } from '../lib/space/trainAnswers.ts';

// GAME-118 (2026-12-07 사용자 「이미 푼건 내가 제출했던 답안을 그대로 유지해주면 좋겠는데」).
const json = JSON.stringify;
test('훈련 답안 키는 회원·문제·단계별로 분리하고 구분자 충돌을 막는다', () => {
  assert.equal(trainAnswerKey('member', 'TR-1', 2), 'classflow:train:member:TR-1:2');
  const keys = [['a', 'p', 1], ['b', 'p', 1], ['a', 'q', 1], ['a', 'p', 2], ['a:p', 'q', 1], ['a', 'p:q', 1]].map((v) => trainAnswerKey(...v));
  assert.equal(new Set(keys).size, keys.length);
});

test('2·3단계는 초안 → 맞힌 코드 → 시작 코드 순서로 원문을 복원한다', () => {
  const correct = 'print("맞힘")\n';
  const draft = '  # 계속 작성\n';
  assert.equal(restoreTrainAnswer(json(draft), json(correct), '# 시작'), draft);
  assert.equal(restoreTrainAnswer(null, json(correct), '# 시작'), correct);
  assert.equal(restoreTrainAnswer(null, null, '# 시작'), '# 시작');
  assert.equal(restoreTrainAnswer(json(''), json(correct), '# 시작'), '');
});

test('1단계도 빈칸 전체와 일부만 작성한 초안을 그대로 보존한다', () => {
  assert.deepEqual(restoreTrainAnswer(json(['', ' 2 ']), json(['range', '3']), ['', '']), ['', ' 2 ']);
  assert.deepEqual(restoreTrainAnswer(null, json(['range', '3']), ['', '']), ['range', '3']);
  assert.deepEqual(restoreTrainAnswer(null, null, ['', '']), ['', '']);
});

test('깨진 JSON·잘못된 유형·빈칸 수 변경은 다음 유효한 후보를 쓴다', () => {
  for (const bad of ['{', 'null', '7', '{}', json(['code'])]) {
    assert.equal(restoreTrainAnswer(bad, json('correct'), 'starter'), 'correct');
  }
  for (const bad of [json('code'), json(['one']), json(['one', 2])]) {
    assert.deepEqual(restoreTrainAnswer(bad, json(['a', 'b']), ['', '']), ['a', 'b']);
  }
  assert.equal(restoreTrainAnswer('{', '{}', 'starter'), 'starter');
});

test('초안 수정·삭제는 맞힌 답안을 보존하고 다른 회원에게 노출하지 않는다', () => {
  const data = new Map();
  const storage = () => ({ getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: (k) => data.delete(k) });
  const key = trainAnswerKey('a', 'p', 3);
  saveTrainAnswer(key, 'correct', 'submitted', storage);
  saveTrainAnswer(key, 'draft', 'editing', storage);
  assert.equal(readTrainAnswer(key, 'starter', storage), 'editing');
  assert.equal(readTrainAnswer(trainAnswerKey('b', 'p', 3), 'starter', storage), 'starter');
  clearTrainDraft(key, storage);
  assert.equal(data.has(`${key}:draft`), false);
  assert.equal(readTrainAnswer(key, 'starter', storage), 'submitted');
});

test('localStorage 접근·읽기·쓰기·삭제 실패는 예외를 내지 않는다', () => {
  const fail = () => { throw new Error('blocked'); };
  for (const storage of [fail, () => ({ getItem: fail, setItem: fail, removeItem: fail })]) {
    assert.equal(readTrainAnswer('key', 'starter', storage), 'starter');
    assert.doesNotThrow(() => saveTrainAnswer('key', 'draft', '', storage));
    assert.doesNotThrow(() => clearTrainDraft('key', storage));
  }
});
