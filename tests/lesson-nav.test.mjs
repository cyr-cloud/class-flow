import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chapterList, filterChapters } from '../lib/lecture/chapters.ts';
import { clickedJustNow } from '../lib/lecture/deckClick.ts';

// CLS-85 학생 장 목차
test('chapterList: 장 수만큼, 교안 제목·실습·퀴즈 표시를 붙인다', () => {
  const list = chapterList(4, [{ slideNo: 2, title: '실습 1 가이드', kind: 'lab', labNo: 1, items: [] }, { slideNo: 3, title: '퀴즈 1', items: [{}, {}] }]);
  assert.equal(list.length, 4);
  assert.deepEqual(list[0], { no: 1, title: '', lab: null, quiz: 0 });
  assert.equal(list[1].lab, 1);
  assert.equal(list[2].quiz, 2);
  assert.deepEqual(chapterList(0, []), []);
});

test('filterChapters: 숫자는 장 번호, 글자는 제목·실습 번호로 찾는다', () => {
  const list = chapterList(30, [{ slideNo: 13, title: '실습 1 가이드 · 출전 준비', kind: 'lab', labNo: 1 }, { slideNo: 25, title: 'Step 정리' }]);
  assert.deepEqual(filterChapters(list, '2').map((c) => c.no), [2, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29]);
  assert.deepEqual(filterChapters(list, '가이드').map((c) => c.no), [13]);
  assert.deepEqual(filterChapters(list, 'step').map((c) => c.no), [25]);
  assert.equal(filterChapters(list, '  ').length, 30);
});

// CLS-83 화면 클릭으로는 넘기지 않는다
test('clickedJustNow: 누른 직후 넘김 요청만 클릭으로 본다', () => {
  assert.equal(clickedJustNow(1000, 1050), true);
  assert.equal(clickedJustNow(1000, 1500), false);
  assert.equal(clickedJustNow(-Infinity, 10), false);
});
