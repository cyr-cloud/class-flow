import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { rewardOf, rewardKind, leftOf, earnAfter, trainEarn, bankEarn, CODE_REWARD } from '../lib/practice/reward.ts';
import { TRAIN_STAGES } from '../lib/space/trainRules.ts';

// PRAC-18: 문제마다 받을 발자국 표시는 DB 규칙과 같은 숫자여야 한다
const member = { today: 0, cap: 1000, bonus: false };

test('기본 숫자가 DB 규칙과 같다: 고르기·빈칸 1, 코드 2·4·8(합계 14)', () => {
  assert.deepEqual(TRAIN_STAGES.map((s) => s.reward), [CODE_REWARD[1], CODE_REWARD[2], CODE_REWARD[3]]);
  const sql = readFileSync(new URL('../docs/sql/20261214_practice_bank_footprints.sql', import.meta.url), 'utf8');
  assert.match(sql, /when k\.kind in \('pick', 'fill'\) then 1 else public\.train_reward\(p_stage\) end \* \(case when bonus then 2 else 1 end\)/);
  assert.equal(rewardOf('single', {}, member).total, 1);
  // 직접 쓰는 단답형은 2개(PRAC-45). 순서 · 짝맞추기 · 고르기는 1개
  assert.equal(rewardOf('write', {}, member).total, 2);
  assert.deepEqual(['pick', 'fill', 'order', 'match', 'spot', 'steps'].map(rewardKind), ['single', 'write', 'single', 'single', 'single', 'steps']);
  const code = rewardOf('steps', {}, member);
  assert.deepEqual(code.stages.map((s) => s.label), ['2', '4', '8']);
  assert.equal(code.total, 14);
  assert.equal(code.left, 14);
});

test('2배는 파이썬 훈련 문제만(PRAC-30): 훈련 문제는 실제 받는 수로, 다른 문제는 1배', () => {
  const two = { ...member, bonus: true };
  const r = rewardOf('steps', {}, two, true);
  assert.equal(r.bonus, true);
  assert.deepEqual(r.stages.map((s) => s.amount), [4, 8, 16]);
  assert.equal(r.total, 28);
  const bank = rewardOf('steps', {}, two);
  assert.equal(bank.bonus, false);
  assert.equal(bank.total, 14);
  assert.equal(rewardOf('single', {}, two).total, 1);
  assert.deepEqual(leftOf('steps', {}, two, true), { left: 28, total: 28 });
  assert.deepEqual(leftOf('single', {}, two), { left: 1, total: 1 });
  // 하루 한도는 2배 뒤 수 기준: 남은 자리만큼만
  assert.equal(rewardOf('steps', {}, { today: 990, cap: 1000, bonus: true }, true).capLeft, 10);
  // DB도 같다: 문제은행 채점은 2배를 곱하지 않고, 훈련 채점은 곱한다
  const bankSql = readFileSync(new URL('../docs/sql/20261216_practice_bank_no_bonus.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(bankSql, /case when bonus then 2/);
  assert.match(bankSql, /amt := case when k\.kind in \('pick', 'fill'\) then 1 else public\.train_reward\(p_stage\) end;/);
  const trainSql = readFileSync(new URL('../docs/sql/20261213_practice_train.sql', import.meta.url), 'utf8');
  assert.match(trainSql, /public\.train_reward\(p_stage\) \* \(case when bonus then 2 else 1 end\)/);
});

test('받음 · 정답을 봐서 0 · 첫 시도에만 지급 0', () => {
  const r = rewardOf('steps', { 1: 'got', 2: 'revealed' }, member);
  assert.deepEqual(r.stages.map((s) => s.label), ['받음', '정답을 봐서 0', '8']);
  assert.equal(r.left, 8);
  const pick = rewardOf('single', { 1: 'lost' }, member);
  assert.equal(pick.stages[0].label, '첫 시도에만 지급 · 0');
  assert.equal(pick.left, 0);
});

test('고르기만 첫 시도에 틀리면 0, 빈칸은 다시 맞히면 받는다', () => {
  assert.deepEqual(earnAfter({}, 1, { correct: false }, true), { 1: 'lost' });
  assert.deepEqual(earnAfter({}, 1, { correct: false }, false), {});
  assert.deepEqual(earnAfter({}, 1, { correct: true, gained: 1 }), { 1: 'got' });
  // 다시 풀기: 이미 받은 단계는 그대로 「받음」
  assert.deepEqual(earnAfter({ 1: 'got' }, 1, { correct: true, gained: 0, already: true }), { 1: 'got' });
  assert.deepEqual(earnAfter({ 1: 'got' }, 1, 'reveal'), { 1: 'got' });
  assert.deepEqual(earnAfter({}, 2, 'reveal'), { 2: 'revealed' });
});

test('마을 회원이 아니면 받을 수 있었던 개수만, 목록에는 숨긴다', () => {
  const r = rewardOf('steps', {}, { today: 0, cap: 0, bonus: true });
  assert.equal(r.eligible, false);
  assert.equal(r.bonus, false);
  assert.equal(r.total, 14);
  assert.equal(leftOf('steps', {}, { today: 0, cap: 0, bonus: false }), null);
  assert.equal(rewardOf('single', {}, null), null);
});

test('하루 1000에 걸리면 실제로 받을 수 있는 만큼 표시', () => {
  const r = rewardOf('steps', {}, { today: 995, cap: 1000, bonus: false });
  assert.equal(r.capLeft, 5);
  assert.equal(r.capped, true);
  assert.equal(rewardOf('steps', {}, member).capped, false);
  // 한도로 0이었던 단계(solved)는 다시 맞히면 받을 수 있으니 남은 수에 넣는다
  assert.equal(rewardOf('steps', { 1: 'solved' }, member).left, 14);
  assert.deepEqual(leftOf('steps', { 1: 'got' }, { today: 1000, cap: 1000, bonus: false }), { left: 12, total: 14 });
});

test('서버 상태 변환: 훈련장 owed는 다시 받을 수 있음, 이상한 값은 버린다', () => {
  assert.deepEqual(trainEarn([{ stage: 1, revealed: false }, { stage: 2, revealed: true }, { stage: 3, revealed: false, owed: true }]), { 1: 'got', 2: 'revealed', 3: 'solved' });
  assert.deepEqual(bankEarn([{ problem: 'LB-1', stage: 1, state: 'lost' }, { problem: 'LB-1', stage: 4, state: 'got' }, { problem: 'LB-2', stage: 1, state: 'x' }]), { 'LB-1': { 1: 'lost' } });
});

test('상태 SQL은 지급 조건(had)과 같은 기준이고 되돌리기가 있다', () => {
  const sql = readFileSync(new URL('../docs/sql/20261214_practice_bank_status_earn.sql', import.meta.url), 'utf8');
  assert.match(sql, /when g\.gained > 0 then 'got' when g\.revealed then 'revealed' when g\.tries > 0 and k\.kind = 'pick' then 'lost' else 'solved'/);
  assert.doesNotMatch(sql, /practice_bank_submit\(/);
  const rb = readFileSync(new URL('../docs/sql/20261214_practice_bank_status_earn.rollback.sql', import.meta.url), 'utf8');
  assert.doesNotMatch(rb, /'earn'/);
  assert.match(rb, /create or replace function public\.practice_bank_status/);
});
