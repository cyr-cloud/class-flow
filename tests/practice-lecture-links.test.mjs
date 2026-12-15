// PRAC-22 강의 일자 ↔ 과목 매핑이 과목 꼬리표와 같은지
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LECTURE_LINKS, reviewUrl } from '../lib/practice/lectureLinks.ts';

test('매핑된 과목은 course.json에 있고, 그 과목 문제의 꼬리표가 같은 일자다', () => {
  const { items } = JSON.parse(readFileSync(new URL('../content/practice/course.json', import.meta.url), 'utf8'));
  for (const l of LECTURE_LINKS.filter((x) => x.subject)) {
    const mine = items.filter((x) => x.subject === l.subject);
    assert.ok(mine.length > 0, `${l.subject} 문제가 있다`);
    assert.ok(mine.every((x) => (x.tags ?? []).includes(l.tag)), `${l.subject} 꼬리표 = ${l.tag}`);
    assert.equal(reviewUrl(l), `https://class.yuniq-coding.shop/practice/bank/${l.subject}`);
  }
  assert.equal(new Set(LECTURE_LINKS.map((x) => x.tag)).size, LECTURE_LINKS.length);
});
