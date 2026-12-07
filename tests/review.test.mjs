import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveReview } from '../lib/lecture/review.ts';
import { lecturePassUrl } from '../lib/lecture/passUrl.ts';
import { embedDeckUrl } from '../lib/course/days.ts';

const deck = { url: '/lectures/test/', title: 'test', steps: [2, 1] };
const slides = [{ slideNo: 1, pdfPage: 1 }, { slideNo: 2, content: { type: 'survey' } }, { slideNo: 3, pdfPage: 2 }];
test('CLS-60: local navigation preserves teacher state and follows steps and inserted pages', () => {
  const teacher = { page: 1, step: 1 };
  let own = moveReview(deck, slides, teacher, 1);
  assert.deepEqual(own, { page: 1, step: 2 });
  own = moveReview(deck, slides, own, 1);
  assert.deepEqual(own, { page: 2, step: 0 });
  own = moveReview(deck, slides, own, 1);
  assert.deepEqual(own, { page: 3, step: 0 });
  assert.deepEqual(moveReview(deck, slides, own, 1), { page: 3, step: 1 });
  assert.deepEqual(teacher, { page: 1, step: 1 });
});
test('CLS-60: boundaries and backwards steps', () => {
  assert.deepEqual(moveReview(deck, slides, { page: 1, step: 0 }, -1), { page: 1, step: 0 });
  assert.deepEqual(moveReview(deck, slides, { page: 3, step: 1 }, -1), { page: 3, step: 0 });
  assert.deepEqual(moveReview(deck, slides, { page: 3, step: 1 }, 1), { page: 3, step: 1 });
});
test('CLS-60: review pass retains course/day/key and omits live', () => {
  const url = new URL(lecturePassUrl(embedDeckUrl('/lectures/test/'), { course: 'course', day: '2026-12-07', key: 'a+b' }), 'http://localhost');
  assert.equal(url.searchParams.get('to'), '/lectures/test/index.html');
  assert.equal(url.searchParams.get('key'), 'a+b');
  assert.equal(url.searchParams.get('course'), 'course');
  assert.equal(url.searchParams.get('day'), '2026-12-07');
});
