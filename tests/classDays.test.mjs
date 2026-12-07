import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blockDefaultTitle, moveInOrder, parseBlockInput, scheduleDate, dayTitle, parseDate, parseDayInput, parseLinks, linksToText, splitDays, seoulToday, dayPath, newLiveCode, cleanLiveCode, embedDeckUrl} from '../lib/course/days.ts';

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

test('course home block input (CLS-03·05·08)', () => {
  const ok = parseBlockInput({kind: 'links', title: '  팀플   링크 ', body_md: '데이터 · 디자인', links: 'ERD | https://dbdiagram.io\nhttps://coolors.co'});
  assert.equal(ok.ok, true);
  assert.equal(ok.value.title, '팀플 링크');
  assert.equal(ok.value.links.length, 2);
  assert.equal(ok.value.links[1].label, 'coolors.co');
  assert.equal(ok.value.visible, true);
  assert.equal(parseBlockInput({kind: 'notice'}).value.title, '수업 공지');
  assert.equal(blockDefaultTitle('extra'), '추가 학습자료');
  assert.equal(parseBlockInput({kind: 'notice', visible: false}).value.visible, false);
  // 강사 연락처는 LEGAL-20 전까지 막는다
  assert.equal(parseBlockInput({kind: 'contact', title: '연락처'}).ok, false);
  assert.equal(parseBlockInput({kind: 'links', links: 'http://not-https.example'}).errors.links.includes('1번째'), true);
  assert.equal(parseBlockInput({kind: 'notice', body_md: 'a'.repeat(8001)}).ok, false);
  assert.equal(parseBlockInput({kind: 'notice', title: 'x'.repeat(61)}).ok, false);
});

test('block move keeps everything and stops at the ends', () => {
  assert.deepEqual(moveInOrder(['a', 'b', 'c'], 'b', -1), ['b', 'a', 'c']);
  assert.deepEqual(moveInOrder(['a', 'b', 'c'], 'b', 1), ['a', 'c', 'b']);
  assert.equal(moveInOrder(['a', 'b'], 'a', -1), null);
  assert.equal(moveInOrder(['a', 'b'], 'b', 1), null);
  assert.equal(moveInOrder(['a'], 'z', 1), null);
});

test('schedule table date', () => {
  assert.equal(scheduleDate('2027-01-07'), '01.07 (목)');
  assert.equal(scheduleDate('2026-11-03'), '11.03 (화)');
});

test('live code is random lowercase, never derived from the day (CLS-42)', () => {
  const code = newLiveCode((n) => Uint8Array.from({length: n}, (_, i) => i * 7));
  assert.match(code, /^[a-z0-9]{10}$/);
  assert.equal(cleanLiveCode(code), code);
  assert.equal(cleanLiveCode('ABC'), null);
  assert.equal(cleanLiveCode('short'), null);
  assert.equal(cleanLiveCode(undefined), null);
});

test('embedDeckUrl only embeds pages that allow it (CLS-42)', () => {
  assert.equal(embedDeckUrl('https://drive.google.com/file/d/AbC_12-x/view?usp=sharing'), 'https://drive.google.com/file/d/AbC_12-x/preview');
  assert.equal(embedDeckUrl('https://docs.google.com/presentation/d/XyZ9/edit#slide=id.p'), 'https://docs.google.com/presentation/d/XyZ9/embed');
  assert.equal(embedDeckUrl('https://cdn.example.com/w3d1.pdf'), 'https://cdn.example.com/w3d1.pdf');
  assert.equal(embedDeckUrl('http://cdn.example.com/w3d1.pdf'), null);
  assert.equal(embedDeckUrl('/lectures/w3d1/'), '/lectures/w3d1/index.html'); // CLS-44: 이 사이트 교안은 끼워 넣는다
  assert.equal(embedDeckUrl('/teacher/abc'), null);
  assert.equal(embedDeckUrl('https://notion.so/page'), null);
  assert.equal(embedDeckUrl(null), null);
});

test('day web deck accepts our moving lecture path (CLS-44)', async () => {
  const {lectureIndex, liveWebDeck} = await import('../lib/course/days.ts');
  assert.equal(lectureIndex('/lectures/sesac2-w3d1/'), '/lectures/sesac2-w3d1/index.html');
  assert.equal(lectureIndex('/lectures/sesac2-w3d1'), '/lectures/sesac2-w3d1/index.html');
  assert.equal(lectureIndex('/lectures/../x/'), null);
  assert.equal(liveWebDeck('/lectures/sesac2-w3d1/index.html'), '/lectures/sesac2-w3d1/');
  assert.equal(liveWebDeck('https://example.com/deck.html'), null);
  assert.equal(embedDeckUrl('/lectures/sesac2-w3d1/index.html'), '/lectures/sesac2-w3d1/index.html');
  const parsed = parseDayInput({day: '2026-12-07', title: '', html_url: '/lectures/sesac2-w3d1/'});
  assert.equal(parsed.ok && parsed.value.html_url, '/lectures/sesac2-w3d1/index.html');
});
