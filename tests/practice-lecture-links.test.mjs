// PRAC-22 강의 일자 ↔ 과목 매핑이 과목 꼬리표와 같은지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LECTURE_LINKS, lectureExtras, reviewUrl } from '../lib/practice/lectureLinks.ts';

test('매핑된 과목은 course.json에 있고, 그 과목 문제의 꼬리표가 같은 일자다', () => {
  const { items } = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8'));
  for (const l of LECTURE_LINKS.filter((x) => x.subject)) {
    const mine = items.filter((x) => x.subject === l.subject);
    assert.ok(mine.length > 0, `${l.subject} 문제가 있다`);
    assert.ok(mine.every((x) => (x.tags ?? []).includes(l.tag)), `${l.subject} 꼬리표 = ${l.tag}`);
    // PRAC-40: 강의 링크는 묶음 주소. 묶음은 sets.json에 있고 그날 과목을 담는다
    const sets = JSON.parse(readFileSync(new URL('../content/practice/sets.json', import.meta.url), 'utf8')).sets;
    const set = sets.find((s) => s.id === l.set);
    assert.ok(set && set.lecture === l.lecture && set.include.some((i) => i.subject === l.subject), `${l.lecture} 묶음`);
    assert.equal(reviewUrl(l), `https://class.yuniq-coding.shop/practice/set/${l.set}`);
  }
  assert.equal(new Set(LECTURE_LINKS.map((x) => x.tag)).size, LECTURE_LINKS.length);
});

test('웹교안 이름으로 「더 해 보기」 짝을 찾는다(CLS-142)', () => {
  assert.equal(lectureExtras('sesac2-w3d1')?.set, 'w3d1-prompt');
  assert.equal(lectureExtras('sesac2-w3d4')?.caseId, 'ax02');
  assert.ok(LECTURE_LINKS.every((l) => !l.caseId || /^[a-z]{2}\d{2}$/.test(l.caseId)));
  assert.equal(lectureExtras('sesac2-w4d1')?.set, 'w4d1-doc');
  assert.equal(lectureExtras('sesac2-w5d4')?.set, 'w5d4-ops');
  for (const none of ['sesac2-w9d1', null, undefined, '']) assert.equal(lectureExtras(none), null);
});
