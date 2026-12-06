import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayTitle, parseDate, parseDayInput, parseLinks, linksToText, splitDays, seoulToday, dayPath} from '../lib/course/days.ts';

test('day title matches the Notion day pages', () => {
  assert.equal(dayTitle('2026-11-03'), '26.11.03.Tue');
  assert.equal(dayTitle('2027-01-07'), '27.01.07.Thu');
});

test('parseDate rejects impossible dates', () => {
  assert.equal(parseDate('2027-01-07'), '2027-01-07');
  assert.equal(parseDate('2027-02-30'), null);
  assert.equal(parseDate('27-01-07'), null);
});

test('parseDayInput fills the title from the date and keeps defaults', () => {
  const r = parseDayInput({day: '2027-01-07', summary: '  프롬프트   설계 '});
  assert.equal(r.ok, true);
  assert.equal(r.value.title, '27.01.07.Thu');
  assert.equal(r.value.kind, 'class');
  assert.equal(r.value.summary, '프롬프트 설계');
  assert.equal(r.value.visible, true);
  assert.deepEqual(r.value.extras, []);
});

test('parseDayInput refuses bad kind, non-https decks and bad link lines', () => {
  const r = parseDayInput({day: '2027-01-07', kind: 'party', deck_url: 'http://a.com/x.pdf', extras: '복습 | https://a.com\n이상한 줄'});
  assert.equal(r.ok, false);
  assert.deepEqual(Object.keys(r.errors).sort(), ['deck_url', 'extras', 'kind']);
  assert.match(r.errors.extras, /2번째 줄/);
});

test('links round-trip and get a label from the host when missing', () => {
  const r = parseLinks('공공데이터포털 | https://www.data.go.kr\nhttps://mobbin.com/');
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, [{label: '공공데이터포털', url: 'https://www.data.go.kr/'}, {label: 'mobbin.com', url: 'https://mobbin.com/'}]);
  assert.equal(linksToText(r.value), '공공데이터포털 | https://www.data.go.kr/\nmobbin.com | https://mobbin.com/');
  assert.equal(parseLinks('javascript:alert(1)').ok, false);
});

test('splitDays puts today (or the next day) first and past days newest first', () => {
  const days = ['2027-01-07', '2027-01-08', '2027-01-11', '2027-01-12'].map((day) => ({day}));
  const a = splitDays(days, '2027-01-08');
  assert.equal(a.focus.day, '2027-01-08');
  assert.deepEqual(a.past.map((d) => d.day), ['2027-01-07']);
  assert.deepEqual(a.upcoming.map((d) => d.day), ['2027-01-11', '2027-01-12']);
  assert.equal(splitDays(days, '2027-01-09').focus.day, '2027-01-11');
  assert.equal(splitDays(days, '2027-02-01').focus.day, '2027-01-12');
  assert.equal(splitDays([], '2027-02-01').focus, null);
});

test('seoulToday and dayPath', () => {
  assert.equal(seoulToday(Date.UTC(2027, 0, 6, 15, 30)), '2027-01-07');
  assert.equal(dayPath('sesac-ax', null, '2027-01-07'), '/courses/sesac-ax/d/2027-01-07');
  assert.equal(dayPath('sesac-ax', 'abc', '2027-01-07'), '/courses/sesac-ax/d/2027-01-07?key=abc');
});

import {parseMyCourseInput, periodText, canTeach} from '../lib/course/days.ts';

test('parseMyCourseInput checks slug, dates and order', () => {
  const ok = parseMyCourseInput({title: ' 새싹 2기  AX 플래너 ', slug: 'Sesac-AX-2', org: '업스테이지', starts_on: '2027-01-07', ends_on: '2027-05-18'});
  assert.equal(ok.ok, true);
  assert.deepEqual(ok.value, {title: '새싹 2기 AX 플래너', slug: 'sesac-ax-2', org: '업스테이지', starts_on: '2027-01-07', ends_on: '2027-05-18', visibility: 'draft'});
  const bad = parseMyCourseInput({title: '', slug: 'a b', starts_on: '2027-05-18', ends_on: '2027-01-07'});
  assert.deepEqual(Object.keys(bad.errors).sort(), ['ends_on', 'slug', 'title']);
});

test('periodText and canTeach', () => {
  assert.equal(periodText('2027-01-07', '2027-05-18'), '2027.01.07 ~ 05.18');
  assert.equal(periodText('2026-12-21', '2027-05-18'), '2026.12.21 ~ 2027.05.18');
  assert.equal(periodText(null, null), '');
  assert.equal(canTeach(['student']), false);
  assert.equal(canTeach(['student', 'instructor']), true);
  assert.equal(canTeach(['admin']), true);
});

test('parseDayLessonInput takes a title and an optional screen code', async () => {
  const {parseDayLessonInput} = await import('../lib/course/days.ts');
  assert.deepEqual(parseDayLessonInput({title: '  메일   다듬기 ', code: 'm41'}), {ok: true, value: {title: '메일 다듬기', code: 'M41'}});
  assert.deepEqual(parseDayLessonInput({title: '실습', code: ''}), {ok: true, value: {title: '실습', code: null}});
  const bad = parseDayLessonInput({title: '', code: 'M 41'});
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.title && bad.errors.code);
});
