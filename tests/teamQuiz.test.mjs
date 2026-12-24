// 오피스 조별 퀴즈 점수 규칙(GAME-284). 채점은 마을 서버(chat-server/teamQuiz.mjs)에서만 한다.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {askQuestion, cleanQuestion, endTeamQuiz, newTeamQuiz, pickAnswer, ranking, revealQuestion, scoreQuestion, teamQuizView} from '../chat-server/teamQuiz.mjs';
import {DEFAULT_TEAM_QUIZ_SETS, TEAM_QUIZ_TEAMS, boardRows, multCall, multOf} from '../lib/space/teamQuiz.ts';
import {OFFICE_ZONES} from '../lib/space/office.ts';

const Q = {question: '오늘 배운 것은?', choices: ['가', '나', '다', '라'], answer: 2};
const game = (bonus = true) => newTeamQuiz({host: 'teacher', teams: ['team1', 'team2', 'team3'], bonus});

test('조원 한 명이라도 맞히면 그 조 +1, 여러 명이 맞혀도 1점', () => {
  const r = scoreQuestion([
    {team: 'team1', choice: 2, at: 5}, {team: 'team1', choice: 2, at: 6}, {team: 'team1', choice: 0, at: 7},
    {team: 'team2', choice: 1, at: 1},
    {team: 'team3', choice: 0, at: 2}, {team: 'team3', choice: 2, at: 9},
  ], 2, false);
  const by = Object.fromEntries(r.rows.map((x) => [x.team, x]));
  assert.equal(by.team1.gained, 1);
  assert.equal(by.team1.right, 2);
  assert.equal(by.team2.gained, 0);
  assert.equal(by.team3.gained, 1, '틀린 조원이 있어도 한 명이 맞히면 1점');
  assert.ok(r.rows.every((x) => !x.first), '보너스 끄면 먼저 맞힌 조 표시 없음');
});

test('가장 먼저 맞힌 조 +1 보너스(켜졌을 때만, 틀린 답이 더 빨라도 맞힌 시각으로)', () => {
  const picks = [{team: 'team2', choice: 0, at: 1}, {team: 'team3', choice: 2, at: 4}, {team: 'team1', choice: 2, at: 8}];
  const on = scoreQuestion(picks, 2, true);
  assert.equal(on.first, 'team3');
  assert.deepEqual(on.rows.map((x) => [x.team, x.gained]), [['team2', 0], ['team3', 2], ['team1', 1]]);
  assert.equal(scoreQuestion(picks, 2, false).rows.find((x) => x.team === 'team3').gained, 1);
  assert.equal(scoreQuestion([{team: 'team1', choice: 0, at: 1}], 2, true).first, null, '아무도 못 맞히면 보너스 없음');
});

test('한 번 고르면 바꿀 수 없고, 출제자는 못 고르고, 조가 없으면 못 고른다', () => {
  const g = game();
  assert.equal(pickAnswer(g, 'a', 'team1', 2, 1).ok, false, '문항 전에는 못 고름');
  assert.ok(askQuestion(g, Q, 0).ok);
  assert.ok(pickAnswer(g, 'a', 'team1', 0, 1).ok);
  assert.equal(pickAnswer(g, 'a', 'team1', 2, 2).ok, false, '두 번째 선택은 거절');
  assert.equal(pickAnswer(g, 'teacher', 'team1', 2, 2).ok, false);
  assert.equal(pickAnswer(g, 'b', 'hall', 2, 2).ok, false);
  assert.equal(pickAnswer(g, 'b', 'team2', 7, 2).ok, false);
  assert.equal(revealQuestion(g).result.rows.find((r) => r.team === 'team1').gained, 0, '처음 고른 0번(오답)으로 채점');
});

test('문항을 넘기며 점수가 쌓이고, 공개 전에는 다음 문항을 못 낸다', () => {
  const g = game();
  askQuestion(g, Q, 0);
  assert.equal(askQuestion(g, Q, 1).ok, false);
  pickAnswer(g, 'a', 'team1', 2, 1); pickAnswer(g, 'b', 'team2', 2, 2);
  revealQuestion(g);
  assert.deepEqual(g.scores, {team1: 2, team2: 1});
  askQuestion(g, {...Q, answer: 0}, 3);
  pickAnswer(g, 'b', 'team2', 0, 4); pickAnswer(g, 'c', 'team2', 0, 5);
  revealQuestion(g);
  assert.deepEqual(g.scores, {team1: 2, team2: 3});
  assert.deepEqual(endTeamQuiz(g), [{team: 'team2', score: 3, rank: 1}, {team: 'team1', score: 2, rank: 2}]);
  assert.equal(askQuestion(g, Q, 9).ok, false, '끝난 판');
});

test('같은 점수는 같은 등수, 0점 조는 순위에서 뺀다', () => {
  assert.deepEqual(ranking({team10: 2, team2: 2, team3: 1, team4: 0}), [{team: 'team2', score: 2, rank: 1}, {team: 'team10', score: 2, rank: 1}, {team: 'team3', score: 1, rank: 3}]);
});

test('정답은 공개 전에는 아무에게도 안 보이고, 내가 고른 것만 내게 보인다', () => {
  const g = game();
  askQuestion(g, Q, 0);
  pickAnswer(g, 'a', 'team1', 1, 1);
  const v = teamQuizView(g, 'a');
  assert.equal(JSON.stringify(teamQuizView(g, 'b')).includes('"answer"'), false);
  assert.equal(v.question.choices.length, 4);
  assert.equal('answer' in v.question, false);
  assert.deepEqual(v.mine, {team: 'team1', choice: 1});
  assert.deepEqual(v.answered, {team1: 1});
  assert.equal(teamQuizView(g, 'b').mine, undefined);
  revealQuestion(g);
  assert.equal(teamQuizView(g, 'b').last.answer, 2);
  askQuestion(g, Q, 5);
  assert.equal(teamQuizView(g, 'b').last, undefined, '다음 문항이 나오면 앞 결과는 내린다');
});

test('문항 모양 검사: 보기 4개 · 정답 0~3', () => {
  assert.equal(cleanQuestion({question: 'q', choices: ['a', 'b', 'c'], answer: 0}), null);
  assert.equal(cleanQuestion({question: 'q', choices: ['a', 'b', 'c', ''], answer: 0}), null);
  assert.equal(cleanQuestion({question: 'q', choices: ['a', 'b', 'c', 'd'], answer: 4}), null);
  assert.deepEqual(cleanQuestion({question: '  q  ', choices: ['a', 'b', 'c', 'd'], answer: '3'}), {question: 'q', choices: ['a', 'b', 'c', 'd'], answer: 3, x: 1});
});

test('앱이 쓰는 조 목록 = 오피스 팀 구역, 기본 묶음은 문항 모양이 맞다', () => {
  assert.deepEqual(TEAM_QUIZ_TEAMS, OFFICE_ZONES.filter((z) => z.id.startsWith('team')).map((z) => z.id));
  const server = readFileSync(new URL('../chat-server/space.mjs', import.meta.url), 'utf8');
  assert.match(server, /teamQuiz\.mjs/, '마을 서버가 채점 모듈을 쓴다');
  assert.match(readFileSync(new URL('../chat-server/Dockerfile', import.meta.url), 'utf8'), /\bteamQuiz\.mjs\b/, '마을 서버 이미지에 채점 모듈이 들어간다');
  assert.ok(DEFAULT_TEAM_QUIZ_SETS.length >= 1);
  for (const set of DEFAULT_TEAM_QUIZ_SETS) for (const q of set.questions) assert.ok(cleanQuestion(q), q.question);
});

test('배수 x2 · x4: 맞힌 점수와 먼저 맞힌 보너스 모두에 곱한다', () => {
  const picks = [{team: 'team1', choice: 2, at: 1}, {team: 'team2', choice: 2, at: 3}, {team: 'team3', choice: 0, at: 0}];
  const by = (bonus, x) => Object.fromEntries(scoreQuestion(picks, 2, bonus, x).rows.map((r) => [r.team, r.gained]));
  assert.deepEqual(by(true, 4), {team1: 8, team2: 4, team3: 0});
  assert.deepEqual(by(false, 4), {team1: 4, team2: 4, team3: 0});
  assert.deepEqual(by(true, 2), {team1: 4, team2: 2, team3: 0});
  assert.deepEqual(by(true, 1), {team1: 2, team2: 1, team3: 0});
});

test('배수는 서버에 저장한 문항 값으로만 채점하고, x1 · x2 · x4 밖은 받지 않는다', () => {
  assert.equal(cleanQuestion(Q).x, 1);
  assert.equal(cleanQuestion({...Q, x: 4}).x, 4);
  assert.equal(cleanQuestion({...Q, x: 3}), null);
  assert.equal(cleanQuestion({...Q, x: 100}), null);
  const g = game(true);
  askQuestion(g, Q, 0); pickAnswer(g, 'a', 'team1', 2, 1); revealQuestion(g);
  askQuestion(g, {...Q, x: 4}, 2);
  assert.equal(teamQuizView(g, 'b').question.x, 4, '학생 화면에 배수가 보인다');
  pickAnswer(g, 'b', 'team2', 2, 3); pickAnswer(g, 'c', 'team1', 0, 4);
  revealQuestion(g);
  assert.deepEqual(g.scores, {team1: 2, team2: 8}, 'x4 문항 하나로 역전');
  assert.deepEqual(g.last.before, {team1: 2}, '리더보드가 쓰는 공개 직전 점수');
  assert.equal(g.last.x, 4);
  assert.deepEqual(teamQuizView(g).played, ['team1', 'team2']);
});

test('리더보드: 점수 순 · 같은 점수 같은 등수 · 공개 직전 등수로 순위 변동(▲)을 센다', () => {
  const rows = boardRows({team1: 2, team2: 8, team3: 2}, ['team1', 'team2', 'team3', 'team4'], {team1: 2, team3: 1});
  assert.deepEqual(rows.map((r) => [r.team, r.rank, r.prevRank, r.gained]), [
    ['team2', 1, 3, 8], ['team1', 2, 1, 0], ['team3', 2, 2, 1], ['team4', 4, 3, 0],
  ]);
  assert.deepEqual(boardRows({team5: 3}).map((r) => r.team), ['team5'], '답한 적 없어도 점수 있는 조는 보인다');
  assert.equal(boardRows({team1: 1}, ['team1'])[0].prevRank, null, '공개 전에는 순위 변동 없음');
});

test('배수 말: x2 찬스 · x4 역전 찬스, x1은 없음', () => {
  assert.equal(multCall(4), 'x4 역전 찬스!');
  assert.equal(multCall(2), 'x2 찬스!');
  assert.equal(multCall(1), null);
  assert.equal(multOf(3), 1);
});
