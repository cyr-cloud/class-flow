// 강사 마이페이지 「내 수업」 순서 (2026-12-30 사용자 「내 수업도 좀더 가독성 좋게」 → 질문지 「할 수업 위, 끝난 수업 아래」)
// 앞으로 할 수업은 가까운 날부터, 끝난 수업은 최근에 한 것부터. 휴강은 수업으로 세지 않는다.

import type { DayKind } from './days.ts';

export interface CourseDay { course_id: string; day: string; kind: DayKind; summary: string }
export interface Dated<T> {
  course: T;
  /** 오늘이거나 앞으로 할 가장 가까운 차시. 차시가 하나도 없으면 null */
  next: CourseDay | null;
  /** 마지막으로 한 차시 */
  last: CourseDay | null;
  done: number;
  total: number;
  /** 달력에 그릴 모든 날(휴강 포함), 날짜 순 */
  days: CourseDay[];
}

export function splitMyCourses<T extends { id: string; title: string }>(courses: readonly T[], days: readonly CourseDay[], today: string): { ahead: Dated<T>[]; ended: Dated<T>[] } {
  const rows = courses.map((course): Dated<T> => {
    const all = days.filter((d) => d.course_id === course.id).sort((a, b) => a.day.localeCompare(b.day)), mine = all.filter((d) => d.kind !== 'off');
    const past = mine.filter((d) => d.day < today);
    return { course, next: mine.find((d) => d.day >= today) ?? null, last: past.at(-1) ?? null, done: past.length, total: mine.length, days: all };
  });
  const byTitle = (a: Dated<T>, b: Dated<T>) => a.course.title.localeCompare(b.course.title, 'ko');
  return {
    // 차시가 없는 수업은 이제 준비할 수업이라 위쪽 맨 뒤에 둔다
    ahead: rows.filter((r) => r.next || r.total === 0).sort((a, b) => (a.next?.day ?? '9999').localeCompare(b.next?.day ?? '9999') || byTitle(a, b)),
    ended: rows.filter((r) => !r.next && r.last).sort((a, b) => b.last!.day.localeCompare(a.last!.day) || byTitle(a, b)),
  };
}

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
/** 2027-01-07 → 「1월 7일(목)」, 올해가 아니면 연도를 붙인다 */
export function koreanDay(day: string, today: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return `${day.slice(0, 4) === today.slice(0, 4) ? '' : `${y}년 `}${m}월 ${d}일(${WEEK[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
}
/** 「오늘」 「내일」 「3일 뒤」 */
export function daysLeft(day: string, today: string): string {
  const n = Math.round((Date.parse(day) - Date.parse(today)) / 864e5);
  return n <= 0 ? '오늘' : n === 1 ? '내일' : `${n}일 뒤`;
}
