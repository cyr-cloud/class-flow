import {test} from 'node:test';
import assert from 'node:assert/strict';
import {summarizeMine, cleanMineIds, pdfUrlOf} from '../lib/live/mine.ts';
import {removeJoined} from '../lib/live/joined.ts';

const item = (id, slideNo, answers, extra = {}) => ({id, slideNo, no: 1, question: `q${id}`, options: ['A', 'B', 'C'], answers, ...extra});
const state = {
  session: {title: '3주차', pdfName: null, pdfKey: null, totalSlides: 3, updatedAt: 5, webDeck: {url: '/lectures/x/', title: 'X', steps: [1]}},
  deck: {slides: [
    {slideNo: 1, title: '퀴즈', items: [item('a', 1, [1]), item('b', 1, [0, 2]), item('s', 1, [])]},
    {slideNo: 2, title: '실습 가이드', labNo: 2, items: [item('p', 2, [], {question: '실습 2 어디까지 했나요?', options: ['🙋 Step 1 하다가 막힘', '✅ Step 1. 하기'], progress: true})]},
    {slideNo: 3, title: '실습 3', labNo: 3, items: []},
  ]},
  responses: [
    {itemId: 'a', responderId: 'me1', choiceIndex: 0, createdAt: 1},
    {itemId: 'a', responderId: 'me2', choiceIndex: 1, createdAt: 2},
    {itemId: 'b', responderId: 'me1', choiceIndex: 0, choiceIndices: [2, 0], createdAt: 1},
    {itemId: 'p', responderId: 'me2', choiceIndex: 1, createdAt: 3},
    {itemId: 'a', responderId: 'other', choiceIndex: 1, createdAt: 9},
  ],
  posts: [
    {id: 'x', slideNo: 2, authorName: '나', description: '완성', imageUrl: '/api/image/abc', ownerId: 'me1', createdAt: 4},
    {id: 'y', slideNo: 2, authorName: '남', description: '남의 것', imageUrl: null, ownerId: 'other', createdAt: 4},
  ],
};

test('summarizeMine keeps only my answers, progress and posts', () => {
  const m = summarizeMine(state, ['me1', 'me2']);
  assert.equal(m.title, '3주차');
  assert.deepEqual(m.quiz, {total: 2, answered: 2, correct: 2}); // a: 나중 답(1) 정답, b: 복수 정답 순서 무관
  assert.deepEqual(m.progress, [{slideNo: 2, question: '실습 2 어디까지 했나요?', state: '✅ Step 1. 하기'}]);
  assert.deepEqual(m.posts.map((p) => p.id), ['x']);
  assert.deepEqual(m.labs, {total: 2, posted: 1}); // 실습 2에 올림, 실습 3은 아직
  assert.equal(m.posts[0].slideTitle, '실습 가이드');
  assert.equal(m.pdfUrl, '/lectures/x/lecture.pdf');
});

test('summarizeMine with an unknown id shows nothing of others', () => {
  const m = summarizeMine(state, ['nobody']);
  assert.deepEqual(m.quiz, {total: 2, answered: 0, correct: 0});
  assert.deepEqual(m.progress, []);
  assert.deepEqual(m.posts, []);
  assert.deepEqual(m.labs, {total: 2, posted: 0});
});

test('cleanMineIds and pdfUrlOf', () => {
  assert.deepEqual(cleanMineIds(['r_1', 'r_1', 'bad id', 3, 'r_2']), ['r_1', 'r_2']);
  assert.deepEqual(cleanMineIds('r_1'), []);
  assert.equal(cleanMineIds(Array.from({length: 30}, (_, i) => `r_${i}`)).length, 20);
  assert.equal(pdfUrlOf({pdfKey: 'local-123', webDeck: null}), null);
  assert.equal(pdfUrlOf({pdfKey: 'https://x.blob/decks/a.pdf', webDeck: null}), 'https://x.blob/decks/a.pdf');
});

test('removeJoined drops one class', () => {
  const list = [{code: 'a', title: '', firstAt: '', lastAt: '', responderIds: []}, {code: 'b', title: '', firstAt: '', lastAt: '', responderIds: []}];
  assert.deepEqual(removeJoined(list, 'a').map((c) => c.code), ['b']);
});
