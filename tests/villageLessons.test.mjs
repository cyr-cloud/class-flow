import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LIVE_MS, MAX_OPEN, liveLessons, markSeen, parseOpen} from '../lib/live/villageRules.ts';

const s = (o = {}) => ({session: {title: '강의', pdfName: 'a.pdf', pdfKey: '/a.pdf', currentSlide: 3, totalSlides: 10, ...o}});
const now = 1_000_000_000;

test('a lesson is live only while the teacher page is open', () => {
  const read = [
    {code: 'a', seen: now - 1000, state: s({title: '나'})},
    {code: 'b', seen: now - LIVE_MS - 1, state: s()},
    {code: 'c', seen: now, state: s({pdfKey: null})},
    {code: 'd', seen: now, state: null},
    {code: 'e', seen: now, state: s({unlisted: true})},
    {code: 'f', seen: now - 10, state: s({title: null})},
  ];
  assert.deepEqual(liveLessons(read, now).map((l) => l.code), ['f', 'a'].sort((x, y) => (x === 'f' ? 'a.pdf' : '나').localeCompare(y === 'f' ? 'a.pdf' : '나', 'ko')));
  assert.deepEqual(Object.keys(liveLessons(read, now)[0]).sort(), ['code', 'current', 'title', 'total']);
});

test('closed lessons leave the list and the list stays small', () => {
  const open = markSeen({old: now - LIVE_MS, keep: now - 5}, 'new', now);
  assert.deepEqual(Object.keys(open).sort(), ['keep', 'new']);
  const many = Object.fromEntries(Array.from({length: 100}, (_, i) => [`c${i}`, now - i]));
  assert.equal(Object.keys(markSeen(many, 'x', now)).length, MAX_OPEN);
});

test('a broken saved list is treated as empty', () => {
  for (const raw of [null, '', 'x', '[]', '3', '{"../a":1,"b":"2"}']) assert.deepEqual(parseOpen(raw), {});
});
