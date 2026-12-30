// 강사 「내 수업」: 할 수업 위, 끝난 수업 아래(최근 순)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysLeft, koreanDay, splitMyCourses } from '../lib/course/myCourseList.ts';

const C = (id) => ({ id, title: id }), D = (course_id, day, kind = 'class') => ({ course_id, day, kind, summary: '' });
test('할 수업은 가까운 날부터, 끝난 수업은 최근부터, 차시 없는 수업은 위쪽 맨 뒤', () => {
  const { ahead, ended } = splitMyCourses(['7월', '12월', '새싹', '빈 수업', '11월'].map(C), [D('7월', '2026-07-24'), D('11월', '2026-11-29'), D('12월', '2026-12-30'), D('새싹', '2027-01-07'), D('새싹', '2026-12-29'), D('새싹', '2026-12-31', 'off')], '2026-12-30');
  assert.deepEqual(ahead.map((r) => [r.course.id, r.next?.day ?? null, r.done, r.total]), [['12월', '2026-12-30', 0, 1], ['새싹', '2027-01-07', 1, 2], ['빈 수업', null, 0, 0]]);
  assert.deepEqual(ended.map((r) => r.course.id), ['11월', '7월']);
  assert.deepEqual(ahead[1].days.map((d) => d.day), ['2026-12-29', '2026-12-31', '2027-01-07']); // 달력에는 휴강도 그린다
});
test('날짜 글', () => {
  assert.equal(koreanDay('2027-01-07', '2026-12-30'), '2027년 1월 7일(목)');
  assert.equal(koreanDay('2026-12-30', '2026-12-30'), '12월 30일(수)');
  assert.deepEqual(['2026-12-30', '2026-12-31', '2027-01-02'].map((d) => daysLeft(d, '2026-12-30')), ['오늘', '내일', '3일 뒤']);
});
