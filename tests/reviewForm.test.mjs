import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanForm, cleanFormResponse, formSummary, formForStudent, parseFormText, PRESET_ITEMS } from '../lib/lecture/reviewForm.ts';

// CLS-109 복습폼
const form = cleanForm({ id: 'form-0001', type: 'form', prompt: '지난 수업 돌아보기', items: [
  { kind: 'choice', q: '정답은?', o: ['가', '나', '다', '라'], a: 2 },
  ...PRESET_ITEMS.map(p => p.item),
] });

test('강사가 적은 글을 문항으로 바꾼다', () => {
  const items = parseFormText('Q. 정답은?\n- 가\n- *나\n- 다\n- 라\n\n오늘 기억에 남는 것은?\n\n(강사만) 하고 싶은 말');
  assert.deepEqual(items, [
    { kind: 'choice', q: '정답은?', o: ['가', '나', '다', '라'], a: 1 },
    { kind: 'text', q: '오늘 기억에 남는 것은?' },
    { kind: 'text', q: '하고 싶은 말', private: true },
  ]);
  assert.throws(() => parseFormText('Q\n- *가\n- *나'));
});

test('응답을 다듬고, 범위 밖 값과 빈 제출을 막는다', () => {
  const r = cleanFormResponse(form, { slideId: 'x', responderId: 'r_a', answers: [2, 7, null, '  어려웠음 ', '', 'TMI'] });
  assert.deepEqual(r.answers, [2, 7, null, '어려웠음', null, 'TMI']);
  assert.throws(() => cleanFormResponse(form, { slideId: 'x', responderId: 'r_a', answers: [4, null, null, null, null, null] }));
  assert.throws(() => cleanFormResponse(form, { slideId: 'x', responderId: 'r_a', answers: [null, 11, null, null, null, null] }));
  assert.throws(() => cleanFormResponse(form, { slideId: 'x', responderId: 'r_a', answers: [null, null, null, null, null, null] }));
  assert.throws(() => cleanFormResponse(form, { slideId: 'x', responderId: 'r_a', answers: [1] }));
});

test('구글 폼 요약처럼 문항별로 센다', () => {
  const rs = [
    { slideId: 'form-0001', responderId: 'a', answers: [2, 7, null, null, null, '음악'] },
    { slideId: 'form-0001', responderId: 'b', answers: [0, 9, null, '어려움', null, null] },
    { slideId: 'form-0001', responderId: 'c', answers: [2, 7, null, null, null, null] },
  ];
  const s = formSummary(form, rs);
  assert.equal(s.count, 3);
  assert.deepEqual(s.items[0], { kind: 'choice', answered: 3, counts: [1, 0, 2, 0], right: 2 });
  assert.equal(s.items[1].average, 7.7);
  assert.equal(s.items[1].counts[6], 2);
  assert.deepEqual(s.items[3].texts, ['어려움']);
  assert.deepEqual(s.distribution, [1, 2]);
  assert.equal(s.average, 0.7);
  assert.equal('a' in formForStudent(form).items[0], false);
  assert.equal(formForStudent(form).items[0].quiz, true);
});
