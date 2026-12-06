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
