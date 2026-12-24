import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chatCsv, chatFileName, chatTxt, mergeLogs, nextCursor, seoulDate, seoulTime} from '../lib/course/chatLog.ts';

// CLS-106 수업 채팅 기록
const m = (id, at, name, text, role = 'student') => ({id, name, role, text, createdAt: at});

test('one day, several live sessions: merged in time order without duplicates', () => {
  const a = {code: 'old', live: false, cut: false, messages: [m('1', '2026-12-24T01:00:00.000Z', '민수', '안녕'), m('2', '2026-12-24T01:05:00.000Z', '강사', '시작해요', 'teacher')]};
  const b = {code: 'new', live: true, cut: false, messages: [m('1', '2026-12-24T05:00:00.000Z', '지아', '오후반'), m('1', '2026-12-24T05:00:00.000Z', '지아', '오후반')]};
  assert.deepEqual(mergeLogs([b, a]).map((x) => x.text), ['안녕', '시작해요', '오후반']);
});

test('paging cursor: smallest id, stops when ids are missing (old server) or do not go back', () => {
  assert.equal(nextCursor([m('120', 't', 'a', 'x'), m('101', 't', 'a', 'y')], null), '101');
  assert.equal(nextCursor([m('80', 't', 'a', 'x')], '101'), '80');
  assert.equal(nextCursor([m('101', 't', 'a', 'x')], '101'), null, 'same page again means the server ignored before');
  assert.equal(nextCursor([{name: 'a', role: 'student', text: 'x', createdAt: 't'}], null), null);
  assert.equal(nextCursor([], null), null);
});

test('Seoul time and date', () => {
  assert.equal(seoulTime('2026-12-24T05:03:07.000Z'), '14:03:07');
  assert.equal(seoulDate('2026-12-24T16:00:00.000Z'), '2026-12-25');
  assert.equal(seoulTime('nope'), '');
});

test('csv: BOM, header, quotes escaped, formula-looking cells defused', () => {
  const csv = chatCsv([m('1', '2026-12-24T05:00:00.000Z', '민수', '그는 "네"라고'), m('2', '2026-12-24T05:01:00.000Z', '해커', '=HYPERLINK("x")')]);
  assert.ok(csv.startsWith('\uFEFF"날짜","시각","이름","구분","내용"'));
  assert.match(csv, /"그는 ""네""라고"/);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
  assert.match(csv, /"14:00:00","민수","학생"/);
});

test('txt: title line and one line per message, teacher marked', () => {
  const txt = chatTxt('3주차 1일', [m('1', '2026-12-24T05:00:00.000Z', '강사', '줄1\n줄2', 'teacher')]);
  assert.match(txt, /^3주차 1일 · 수업 채팅 기록 \(1개\)/);
  assert.match(txt, /\[14:00:00\] 강사\(강사\): 줄1\r?\n    줄2/);
});

test('file name keeps only a date', () => {
  assert.equal(chatFileName('2026-12-24', 'csv'), '2026-12-24-수업채팅.csv');
  assert.equal(chatFileName('../x', 'txt'), 'class-수업채팅.txt');
});

test('who may read is decided on the server: the API and pages go through day_chat_access', () => {
  const archive = readFileSync(new URL('../lib/course/chatArchive.ts', import.meta.url), 'utf8');
  assert.match(archive, /rpc\('day_chat_access'/);
  assert.match(archive, /rpc\('can_view_course'/, 'before the migration only staff can read');
  const route = readFileSync(new URL('../app/api/chat/day/[dayId]/route.ts', import.meta.url), 'utf8');
  assert.match(route, /if \(!access\) return NextResponse\.json\(.*status: 403/);
  assert.match(route, /if \(!access\.staff\) return NextResponse\.json\(.*status: 403/, 'live watching is staff only');
  const sql = readFileSync(new URL('../docs/sql/20261224_class_day_chat_archive.sql', import.meta.url), 'utf8');
  assert.match(sql, /chat_public boolean not null default false/);
  assert.match(sql, /d\.chat_public and d\.visible/);
  assert.match(sql, /revoke all on function public\.day_chat_access\(uuid\) from public, anon/);
  const day = readFileSync(new URL('../app/courses/[slug]/d/[day]/page.tsx', import.meta.url), 'utf8');
  assert.match(day, /chatAccess && !chatAccess\.staff/);
});
