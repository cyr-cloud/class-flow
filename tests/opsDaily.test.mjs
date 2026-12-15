// CLS-80 운영진 「일자별 한눈에」: 날짜마다 실시간 퀴즈·실습·복습을 모으고, 학생은 이름으로 이어 붙인다
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourseDaily, dayLabel, studentsOn, toPracticeDays } from '../lib/ops/daily.ts';

const student = (name, quizAnswered, posts, named = true) => ({ name, named, participation: 80, accuracy: 50, quizAnswered, posts, chats: 0 });
const session = (students, averageParticipation = 60) => ({
  studentCount: students.length, quizItemsRun: 3, activitiesRun: 3, posts: students.reduce((a, s) => a + s.posts, 0),
  averageAccuracy: 50, averageParticipation, items: [], students, postList: [],
});

test('DB 응답 정리: 모양이 다르면 버리고, 빈 이름은 null', () => {
  const rows = toPracticeDays([
    { member: 'm1', name: ' 김철수 ', day: '2026-12-15', solved: 3, revealed: 1 },
    { member: 'm2', name: '', day: '2026-12-15', solved: 2, revealed: 0 },
    { member: '', name: 'x', day: '2026-12-15', solved: 1 },
    { member: 'm3', name: 'y', day: '12/15', solved: 1 },
    null,
  ]);
  assert.deepEqual(rows, [
    { member: 'm1', name: '김철수', day: '2026-12-15', solved: 3, revealed: 1 },
    { member: 'm2', name: null, day: '2026-12-15', solved: 2, revealed: 0 },
  ]);
  assert.deepEqual(toPracticeDays('nope'), []);
});

test('날짜 표: 수업 날 숫자를 더하고, 복습만 한 날도 줄이 생긴다', () => {
  const out = buildCourseDaily(
    [
      { day: '2026-12-15', title: '3주차 2일', sessions: [session([student('김철수', 4, 1), student('이영희', 2, 0)], 70), session([student('김철수', 1, 0)], 40)] },
      { day: '2026-12-14', title: '3주차 1일', sessions: [] },
    ],
    [
      { member: 'm1', name: '김철수', day: '2026-12-15', solved: 5, revealed: 1 },
      { member: 'm2', name: null, day: '2026-12-16', solved: 2, revealed: 0 },
      { member: 'm3', name: '박민수', day: '2026-12-16', solved: 0, revealed: 2 },
    ],
  );
  assert.deepEqual(out.rows.map((r) => r.day), ['2026-12-14', '2026-12-15', '2026-12-16']);
  assert.equal(out.rows[0].live, null);
  assert.deepEqual(out.rows[1].live, { students: 2, quizAnswers: 7, averageParticipation: 55, posts: 1 });
  assert.deepEqual(out.rows[1].practice, { students: 1, solved: 5 });
  assert.equal(out.rows[2].title, null);
  assert.deepEqual(out.rows[2].practice, { students: 1, solved: 2 }); // 정답만 본 회원은 「복습한 학생」이 아니다
});

test('학생별 표: 같은 이름은 한 사람, 이름 없는 회원은 번호, 이름 없는 실시간 학생은 뺀다', () => {
  const out = buildCourseDaily(
    [{ day: '2026-12-15', title: 'A', sessions: [session([student('김철수', 4, 1), student('학생 1', 3, 0, false)])] }],
    [
      { member: 'm1', name: '김철수', day: '2026-12-15', solved: 5, revealed: 0 },
      { member: 'm1', name: '김철수', day: '2026-12-16', solved: 2, revealed: 0 },
      { member: 'm2', name: null, day: '2026-12-16', solved: 1, revealed: 0 },
    ],
  );
  assert.equal(out.unnamedLive, 1);
  assert.equal(out.rows[0].unnamedLive, 1);
  assert.deepEqual(studentsOn(out, '2026-12-16').map((s) => [s.name, s.practice, s.live]), [['김철수', 2, false], ['이름 없는 회원 1', 1, false]]);
  assert.deepEqual(out.students.map((s) => [s.name, s.named]), [['김철수', true], ['이름 없는 회원 1', false]]);
  const kim = out.students[0];
  assert.deepEqual(kim.byDay['2026-12-15'], { quiz: 4, posts: 1, practice: 5, live: true });
  assert.deepEqual(kim.byDay['2026-12-16'], { quiz: 0, posts: 0, practice: 2, live: false });
  assert.deepEqual(kim.total, { quiz: 4, posts: 1, practice: 7, liveDays: 1 });
});

test('날짜 글자', () => {
  assert.equal(dayLabel('2026-12-15'), '12.15 (화)');
  assert.equal(dayLabel('2027-01-03'), '1.3 (일)');
});
