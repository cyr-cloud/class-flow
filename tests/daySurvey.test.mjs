import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkSurveyToken, fromSeoulInput, gateView, makeSurveyToken, parseSurveyAnswer, parseSurveySetting, seoulText, toSeoulInput} from '../lib/course/daySurvey.ts';
import {realAnswers, scoreRows} from '../lib/course/daySurvey.ts';
import {checkPass, makePass} from '../lib/lecture/pass.ts';

const at = (v) => Date.parse(`2026-12-${v}:00+09:00`);
const gate = {day_id: 'd', course_id: 'c', live: false, enabled: true, deck_open: false, guide_open: false, open_lessons: [1],
  guide_from: '2026-12-30T10:00:00Z', guide_to: '2026-12-30T13:00:00Z', survey_from: '2026-12-30T11:30:00Z', survey_to: '2027-01-13T14:59:00Z'};
const nobody = {done: false, manager: false};
const DAY = '11111111-1111-4111-8111-111111111111', ANSWER = '22222222-2222-4222-8222-222222222222';

const both = (open, why, surveyOpen) => ({deck: {open, why}, guide: {open, why}, surveyOpen});

test('자료는 수업 시간과 설문을 보낸 사람에게만 열린다', () => {
  assert.deepEqual(gateView(null, nobody), both(true, 'off', false));
  assert.deepEqual(gateView(gate, nobody, at('30T18:59')), both(false, 'before', false));
  assert.deepEqual(gateView(gate, nobody, at('30T19:00')), both(true, 'class', false));
  assert.deepEqual(gateView(gate, nobody, at('30T20:30')), both(true, 'class', true));
  assert.deepEqual(gateView(gate, nobody, at('30T22:00')), both(false, 'survey', true));
  assert.deepEqual(gateView(gate, nobody, Date.parse('2027-01-14T00:00:00+09:00')), both(false, 'closed', false));
  assert.equal(gateView(gate, {done: true, manager: false}, Date.parse('2027-03-01')).guide.open, true);
  assert.equal(gateView({...gate, live: true}, nobody, at('30T23:30')).deck.open, true);
  assert.equal(gateView(gate, {done: false, manager: true}, at('29T10:00')).deck.why, 'manager');
});

test('공개 버튼은 교안과 가이드에 따로 걸린다 (CLS-118)', () => {
  const late = at('30T23:00');
  assert.deepEqual(gateView({...gate, deck_open: true}, nobody, late), {deck: {open: true, why: 'public'}, guide: {open: false, why: 'survey'}, surveyOpen: true});
  assert.deepEqual(gateView({...gate, deck_open: true, guide_open: true}, nobody, at('29T10:00')), both(true, 'public', false));
  const plain = {...gate, enabled: false, guide_from: null, guide_to: null, survey_from: null, survey_to: null, guide_open: true};
  assert.deepEqual(gateView(plain, nobody, late), {deck: {open: false, why: 'private'}, guide: {open: true, why: 'public'}, surveyOpen: false});
  assert.equal(gateView({...plain, live: true}, nobody, late).deck.open, true);
});

test('설문 표시는 그 차시에만 통한다', () => {
  const t = makeSurveyToken('s', DAY, ANSWER);
  assert.equal(checkSurveyToken('s', DAY, t), true);
  assert.equal(checkSurveyToken('s', ANSWER, t), false);
  assert.equal(checkSurveyToken('x', DAY, t), false);
  assert.equal(checkSurveyToken('', DAY, makeSurveyToken('', DAY, ANSWER)), false);
  for (const bad of [null, '', 'a.b', t + 'x', t.slice(0, -1)]) assert.equal(checkSurveyToken('s', DAY, bad), false);
});

test('답과 설정을 확인한다', () => {
  assert.equal(parseSurveyAnswer({rating: '0', helpful: 'a'}).ok, false);
  assert.equal(parseSurveyAnswer({rating: '10', helpful: '  '}).ok, false);
  assert.equal(parseSurveyAnswer({rating: '10', helpful: 'a', improve: ' '}).ok, false);
  assert.deepEqual(parseSurveyAnswer({rating: '10', helpful: ' 좋아요 ', improve: '없음'}).value, {rating: 10, helpful: '좋아요', improve: '없음', tool_rating: null, wish: '', next_topic: '', email: null, news: null});
  const c = {rating: '9', helpful: 'a', improve: 'b', email: ' Me@Ex.com ', news: 'no'};
  assert.equal(parseSurveyAnswer(c, true).value.email, 'me@ex.com');
  assert.equal(parseSurveyAnswer(c, true).value.news, false);
  assert.equal(parseSurveyAnswer(c).value.email, null);
  for (const bad of [{email: ''}, {email: 'a@b'}, {news: ''}]) assert.equal(parseSurveyAnswer({...c, ...bad}, true).ok, false);
  assert.equal(toSeoulInput(fromSeoulInput('2026-12-30T19:00')), '2026-12-30T19:00');
  assert.equal(seoulText('2026-12-30T10:00:00Z'), '12월 30일(수) 오후 7시');
  assert.equal(seoulText('2026-12-29T15:05:00Z'), '12월 30일(수) 오전 12시 5분');
  const f = {guide_from: '2026-12-30T19:00', guide_to: '2026-12-30T22:00', survey_from: '2026-12-30T20:30', survey_to: '2027-01-13T23:59', open_lessons: '1, 1 2', enabled: 'on'};
  assert.deepEqual(parseSurveySetting(f).value.open_lessons, [1, 2]);
  assert.equal(parseSurveySetting({...f, survey_from: '2026-12-30T22:30'}).ok, false);
  assert.equal(parseSurveySetting({...f, guide_to: '2026-12-30T18:00'}).ok, false);
  assert.equal(parseSurveySetting({...f, open_lessons: '가'}).ok, false);
});

test('수업 시간 통과증은 짧게 끝난다', () => {
  const p = makePass('s', 'deck', 1_700_000_000_000, 600_000);
  assert.equal(checkPass('s', 'deck', p, 1_700_000_500_000), true);
  assert.equal(checkPass('s', 'deck', p, 1_700_000_700_000), false);
});

test('클래스플로우 문항과 결과 그래프 (CLS-130)', () => {
  const f = {rating: '9', helpful: 'a', improve: 'b', tool_rating: '8', wish: ' 다크 모드 '};
  assert.equal(parseSurveyAnswer(f).value.tool_rating, 8);
  assert.equal(parseSurveyAnswer(f).value.wish, '다크 모드');
  assert.equal(parseSurveyAnswer({...f, tool_rating: '11'}).value.tool_rating, null);
  const r = scoreRows([10, 10, 7]);
  assert.equal(r.average, '9.0');
  assert.deepEqual(r.rows.filter(([, n]) => n), [['10점', 2], ['7점', 1]]);
  assert.equal(r.rows.length, 10);
  assert.deepEqual(realAnswers(['없음', ' . ', '없어요!', '', '실습 시간이 없음']), ['실습 시간이 없음']);
});
