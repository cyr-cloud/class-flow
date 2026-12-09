// CLS-72 운영진 참여도: 이름·식별자 없이 숫자만, 문항별 마지막 답 기준
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canSeeOps, opsSession } from '../lib/ops/participation.ts';

const item = (id, answers, no = 1) => ({ id, slideNo: 2, no, question: `  문제   ${id} `, options: ['a', 'b', 'c'], answers });
const deck = { slides: [{ slideNo: 2, title: 'Q', kind: 'quiz', labNo: null, boardId: null, items: [item('q1', [1]), item('q2', [], 2), item('q3', [0], 3)] }] };
const r = (itemId, responderId, choiceIndex, createdAt) => ({ itemId, responderId, choiceIndex, createdAt });

test('문항별 응답 수·정답률, 같은 탭은 마지막 답만', () => {
  const out = opsSession({
    deck,
    responses: [r('q1', 'a', 0, 1), r('q1', 'a', 1, 2), r('q1', 'b', 2, 1), r('q2', 'a', 0, 3)],
    posts: [{ id: 'p', slideNo: 3, authorName: '홍길동', description: '비밀', imageUrl: null, ownerId: 'b' }],
    roster: { a: { name: '김철수', at: 1 } },
  });
  assert.equal(out.students, 2);
  assert.equal(out.posts, 1);
  assert.deepEqual(out.items, [
    { slideNo: 2, no: 1, question: '문제 q1', answered: 2, correct: 1, rate: 50 },
    { slideNo: 2, no: 2, question: '문제 q2', answered: 1, correct: null, rate: null },
  ]);
  const text = JSON.stringify(out);
  for (const secret of ['김철수', '홍길동', '비밀', '"a"', '"b"']) assert.equal(text.includes(secret), false, secret);
});

test('교안이 없으면 문항 없이 0', () => {
  const out = opsSession({ deck: null, responses: [], posts: [] });
  assert.equal(out.students, 0);
  assert.deepEqual(out.items, []);
});

test('운영 화면은 operator·admin만', () => {
  assert.equal(canSeeOps(['operator']), true);
  assert.equal(canSeeOps(['admin']), true);
  assert.equal(canSeeOps(['instructor', 'student']), false);
  assert.equal(canSeeOps([]), false);
});
