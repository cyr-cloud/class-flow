import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeTeams, boardOf, cleanPlan, cleanWords, nextStep, sameKey, scoreQuiz, scoreTelepathy } from '../lib/play/model.ts';
const Q = { q: '문제', c: ['가', '나', '다', '라'], a: 2, x: 1 };
const plan = { teams: 10, items: [{ id: 'a', kind: 'quiz', title: '강사 퀴즈', seconds: 20, questions: [Q, { ...Q, x: 4 }] }, { id: 'b', kind: 'telepathy', title: '', seconds: 60, topics: [{ t: 'AI', x: 1 }] }], guide: { title: '출석', body: '하루 한 번', href: '/space' } };
const A = (pid, team, at, rest) => ({ pid, team, at, ...rest });
test('설정 다듬기: 모자란 문제, 같은 보기, 이상한 링크를 막고 빈 이름은 채운다', () => {
  const ok = cleanPlan(plan); assert.ok(ok.ok); assert.equal(ok.plan.items[1].title, '팀 텔레파시');
  assert.ok(!cleanPlan(null).ok);
  for (const q of [{ ...Q, q: ' ' }, { ...Q, c: ['가', '가', '다', '라'] }, { ...Q, c: ['가', '나', '다'] }]) assert.ok(!cleanPlan({ ...plan, items: [{ ...plan.items[0], questions: [q] }] }).ok);
  for (const href of ['javascript:alert(1)', '//evil.com', 'http://a.com']) assert.ok(!cleanPlan({ ...plan, guide: { title: 'x', body: '', href } }).ok);
  assert.equal(cleanPlan({ ...plan, teams: 99, guide: null }).plan.teams, 10);
});
test('순서: 모이기, 소개, 문제, 결과를 지나 콘텐츠 안내와 끝으로 간다', () => {
  let s = { at: 'lobby' }; const seen = [];
  while (s.at !== 'done') { s = nextStep(plan, s); seen.push([s.at, s.item, s.round].filter((v) => v !== undefined).join('')); }
  assert.deepEqual(seen, ['intro0', 'ask00', 'result00', 'ask01', 'result01', 'intro1', 'ask10', 'result10', 'guide', 'done']);
  assert.equal(nextStep({ ...plan, guide: null }, { at: 'result', item: 1, round: 0 }).at, 'done');
});
test('퀴즈: 한 명만 맞혀도 10점, 여러 명이 맞혀도 10점, 가장 먼저 맞힌 팀 5점, 배수는 모두에 곱한다', () => {
  const list = [A('1', 0, 30, { choice: 2 }), A('2', 0, 40, { choice: 2 }), A('3', 1, 10, { choice: 2 }), A('4', 1, 5, { choice: 0 }), A('5', 2, 1, { choice: 1 })];
  const g = (x) => scoreQuiz({ ...Q, x }, list).rows.map((r) => r.gained);
  assert.deepEqual(g(1), [10, 15, 0]); assert.deepEqual(g(4), [40, 60, 0]);
  assert.deepEqual(scoreQuiz(Q, list).counts, [1, 1, 3, 0]); assert.deepEqual(scoreQuiz(Q, []).rows, []);
});
test('텔레파시: 팀원 수가 달라도 같은 조건, 한 명뿐이면 0점, 조금이라도 통하면 1점', () => {
  const w = ['가', '나', '다', '라', '마'], other = ['바', '사', '아', '자', '차'];
  const r = scoreTelepathy(1, [A('1', 0, 1, { words: w }), A('2', 0, 1, { words: w }), A('3', 1, 1, { words: w }), A('4', 1, 1, { words: w }), A('5', 1, 1, { words: w }), A('6', 1, 1, { words: w }), A('7', 2, 1, { words: w }), A('8', 3, 1, { words: w }), A('9', 3, 1, { words: other })]);
  const of = (t) => r.rows.find((x) => x.team === t);
  assert.deepEqual([0, 1, 2, 3].map((t) => [of(t).match, of(t).gained]), [[100, 10], [100, 10], [0, 0], [0, 0]]);
  const few = scoreTelepathy(2, [A('1', 0, 1, { words: w }), A('2', 0, 1, { words: ['가', ...other.slice(1)] }), A('3', 0, 1, { words: other.map((x) => x + 'z') }), A('4', 0, 1, { words: other.map((x) => x + 'y') })]).rows[0];
  assert.deepEqual([few.match, few.gained], [3, 2]); assert.deepEqual(few.words, [{ w: '가', n: 2 }]);
  assert.deepEqual(scoreTelepathy(1, [A('1', 0, 1, { words: ['욕'] }), A('2', 0, 1, { words: ['욕'] })], (x) => x === '욕').rows[0].words, []);
});
test('단어: 띄어쓰기와 대소문자, 문장부호만 다르면 같고, 같은 단어는 한 번만 센다', () => {
  assert.equal(sameKey('Chat GPT!'), sameKey('chatgpt')); assert.notEqual(sameKey('C++'), sameKey('C'));
  assert.deepEqual(cleanWords(['AI', ' a i ', '', '로봇', 3, '여섯째']), ['AI', '로봇']); assert.deepEqual(cleanWords('x'), []);
});
test('점수판: 같은 점수는 같은 등수, 전 등수도 준다', () => {
  assert.deepEqual(activeTeams([{ team: 3 }], { 1: 10 }, 10), [1, 3]);
  const b = boardOf([0, 1, 2], { 0: 10, 1: 40, 2: 10 }, { 0: 10, 2: 5 });
  assert.deepEqual(b.map((r) => [r.team, r.rank, r.was]), [[1, 1, 3], [0, 2, 1], [2, 2, 2]]);
});
