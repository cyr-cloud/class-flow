import test from 'node:test';
import assert from 'node:assert/strict';
import { levelOf, LEVEL_STEPS } from '../lib/footprints/level.ts';
import { parseCsv, quizRows, topicOf } from '../lib/quiz/model.ts';
import { isQuizTopic, QUIZ_TOPICS } from '../lib/quiz/topics.ts';

test('레벨: 칸을 지날 때마다 1 오르고 이번 레벨의 경험치를 알려 준다', () => {
  assert.deepEqual(levelOf(0), { level: 1, left: 15, progress: 0, exp: 0, need: 15 });
  assert.equal(levelOf(14).level, 1); assert.deepEqual(levelOf(15), { level: 2, left: 15, progress: 0, exp: 0, need: 15 }); assert.deepEqual(levelOf(36), { level: 3, left: 14, progress: 0.3, exp: 6, need: 20 });
  assert.equal(LEVEL_STEPS.length, 145); assert.equal(LEVEL_STEPS[94], 8145); assert.equal(LEVEL_STEPS.at(-1), 17870);
  assert.equal(levelOf(8145).level, 96); assert.equal(levelOf(17870).level, 146); assert.deepEqual(levelOf(99999), { level: 146, left: 0, progress: 1, exp: 0, need: 0 });
});

test('레벨 구간은 레벨이 오를수록 줄지 않고 늘어난다(GAME-138)', () => {
  const gaps = LEVEL_STEPS.map((s, i) => s - (LEVEL_STEPS[i - 1] ?? 0));
  assert.ok(gaps.every((g, i) => i === 0 || g >= gaps[i - 1]), gaps.join(','));
  assert.equal(gaps[0], 15); assert.equal(gaps[94], 155); assert.equal(gaps.at(-1), 230);
  // 바꾸기 전 Lv.19(경험치 535)까지는 전보다 늦게 오르지 않는다 — 지금 학생 레벨이 내려가지 않게
  const old = [15, 35, 60, 90, 125, 165, 210, 270, 315, 335, 360, 375, 390, 425, 445, 465, 485, 510];
  old.forEach((s, i) => assert.ok(LEVEL_STEPS[i] <= s, `Lv.${i + 2}`));
});

const HEAD = '번호,존,유형,문제,①,②,③,④,정답 번호,해설';
test('문제 CSV: 따옴표·줄바꿈·BOM을 읽고 주제와 기한을 정한다', () => {
  assert.deepEqual(parseCsv('\uFEFFa,"b,""c""\nd"\r\n1,2'), [['a', 'b,"c"\nd'], ['1', '2']]);
  const r = quizRows(`${HEAD}\nZ1-01,AI 기초,코드,"출력은?\nprint(1)",1,2,3,4,1,해설`);
  assert.equal(r.error, ''); assert.equal(r.rows[0].question, '출력은?\nprint(1)'); assert.equal(r.rows[0].topic, 'ai-basic'); assert.equal(r.rows[0].until, null);
  const t = quizRows('번호,주차,유형,문제,①,②,③,④,정답 번호,해설,근거\nT261201-01,2026-12-01,개념,문제,가,나,다,라,4,해설,weekly');
  assert.equal(t.rows[0].until, '2026-12-29'); assert.equal(t.rows[0].source, 'weekly');
  assert.equal(topicOf('Z6-01'), 'agent'); assert.equal(topicOf('Z7-120'), 'marketing'); assert.equal(topicOf('Q1-01'), null);
});

test('문제 CSV: 잘못된 줄은 몇 번째 줄인지 알려 준다', () => {
  for (const [line, why] of [['Q1,x,개념,문제,가,나,다,라,1,', '번호'], ['Z1-1,x,개념,,가,나,다,라,1,', '문제'], ['Z1-1,x,개념,문제,가,가,다,라,1,', '보기 네 개'], ['Z1-1,x,개념,문제,가,나,다,,1,', '보기 네 개'], ['Z1-1,x,개념,문제,가,나,다,라,5,', '정답 번호']])
    assert.match(quizRows(`${HEAD}\n${line}`).error, new RegExp(`2번째 줄의 ${why}`));
  assert.match(quizRows('a,b').error, /칸 이름/); assert.equal(quizRows(HEAD).error, '문제가 없어요.');
  assert.match(quizRows(`${HEAD}\nZ1-1,x,개념,문제,가,나,다,라,1,\nZ1-1,x,개념,문제2,가,나,다,라,1,`).error, /겹치는/);
});

test('퀴즈 대결 분야: AI 기초·마케팅·Python 문법을 고를 수 있고, 없는 분야는 막는다', () => {
  assert.deepEqual(Object.keys(QUIZ_TOPICS), ['ai-basic', 'marketing', 'python']);
  assert.ok(isQuizTopic('marketing')); assert.ok(isQuizTopic('python')); assert.ok(!isQuizTopic('data')); assert.ok(!isQuizTopic('toString'));
});
