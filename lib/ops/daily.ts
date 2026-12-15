// CLS-80 운영진 화면(/ops) 「일자별 한눈에」: 과정 하나의 날짜마다 실시간 퀴즈 · 실습 제출 · 복습 문제(배움 오솔길) 풀이를 모은다.
// 2026-12-15 사용자 「각 과정 운영자들이 각 과정 학생들이 일자별로 실시간 퀴즈, 실습제출, 복습문제 얼마나 풀었는지 볼수있음 좋겠어」
// 실시간 수업 숫자는 opsSession(CLS-72) 결과를 그대로 더하고, 복습 풀이는 DB 함수 ops_practice_daily가 준 줄(개수만)을 더한다.
// 학생 이어 붙이기는 이름 기준(실시간 수업 통계도 같은 이름을 한 사람으로 센다). 이름을 안 적은 학생은 수업마다 달라 학생별 표에서 뺀다.

import type { OpsSession } from './participation.ts';

/** ops_practice_daily 한 줄: 회원 한 명의 하루 복습 풀이 */
export interface PracticeDay {
  /** 과정마다 다른 가린 값(계정 id가 아니다) */
  member: string;
  /** 그 과정 실시간 수업에서 쓴 이름. 안 적었으면 null */
  name: string | null;
  /** YYYY-MM-DD (서울 기준) */
  day: string;
  /** 맞혀서 푼 단계 수 */
  solved: number;
  /** 풀지 못하고 정답을 본 단계 수 */
  revealed: number;
}

export interface DayInput {
  day: string;
  /** 수업 일자 제목. 수업 일자가 아닌 날(복습만 한 날)은 null */
  title: string | null;
  /** 그날 열린 실시간 수업들(기록이 남아 있는 것만) */
  sessions: OpsSession[];
}

export interface DailyRow {
  day: string;
  title: string | null;
  /** 실시간 수업 기록이 있는 날만 */
  live: { students: number; quizAnswers: number; averageParticipation: number | null; posts: number } | null;
  practice: { students: number; solved: number };
  /** 그날 이름 없이 참여한 실시간 수업 학생 수(학생별 표에는 없다) */
  unnamedLive: number;
}

export interface StudentCell { quiz: number; posts: number; practice: number; live: boolean }

export interface StudentDaily {
  name: string;
  /** 회원 이름을 몰라 「이름 없는 회원 N」으로 보이면 false */
  named: boolean;
  byDay: Record<string, StudentCell>;
  total: { quiz: number; posts: number; practice: number; liveDays: number };
}

export interface CourseDaily {
  rows: DailyRow[];
  students: StudentDaily[];
  /** 학생별 표에서 뺀, 이름 없이 참여한 실시간 수업 학생 수(날짜마다 더한 값) */
  unnamedLive: number;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** DB 응답 → PracticeDay[]. 모양이 다르면 버린다 */
export function toPracticeDays(rows: unknown): PracticeDay[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((r) => r && typeof r.member === 'string' && r.member && typeof r.day === 'string' && DAY.test(r.day))
    .map((r) => ({
      member: r.member,
      name: typeof r.name === 'string' && r.name.trim() ? r.name.trim() : null,
      day: r.day,
      solved: n(r.solved),
      revealed: n(r.revealed),
    }));
}

const average = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null;
};

export function buildCourseDaily(days: DayInput[], practice: PracticeDay[]): CourseDaily {
  const titles = new Map<string, string | null>();
  const sessionsOf = new Map<string, OpsSession[]>();
  for (const d of days) {
    if (!titles.get(d.day)) titles.set(d.day, d.title);
    sessionsOf.set(d.day, [...(sessionsOf.get(d.day) ?? []), ...d.sessions]);
  }
  for (const p of practice) if (!titles.has(p.day)) titles.set(p.day, null);

  // 이름 없는 회원은 「이름 없는 회원 N」(처음 나온 순서)
  const unnamedNo = new Map<string, number>();
  const practiceName = (p: PracticeDay) => {
    if (p.name) return p.name;
    if (!unnamedNo.has(p.member)) unnamedNo.set(p.member, unnamedNo.size + 1);
    return `이름 없는 회원 ${unnamedNo.get(p.member)}`;
  };

  const students = new Map<string, StudentDaily>();
  const cell = (name: string, named: boolean, day: string): StudentCell => {
    let s = students.get(name);
    if (!s) students.set(name, (s = { name, named, byDay: {}, total: { quiz: 0, posts: 0, practice: 0, liveDays: 0 } }));
    return (s.byDay[day] ??= { quiz: 0, posts: 0, practice: 0, live: false });
  };

  let unnamedLive = 0;
  const rows: DailyRow[] = [];
  for (const day of [...titles.keys()].sort()) {
    const sessions = sessionsOf.get(day) ?? [];
    let dayUnnamed = 0;
    for (const st of sessions.flatMap((s) => s.students)) {
      if (!st.named) { unnamedLive += 1; dayUnnamed += 1; continue; }
      const c = cell(st.name, true, day);
      c.quiz += st.quizAnswered;
      c.posts += st.posts;
      c.live = true;
    }
    const todays = practice.filter((p) => p.day === day);
    for (const p of todays) {
      const name = practiceName(p);
      cell(name, Boolean(p.name), day).practice += p.solved;
    }
    rows.push({
      day,
      title: titles.get(day) ?? null,
      live: sessions.length === 0 ? null : {
        students: Math.max(...sessions.map((s) => s.studentCount)),
        quizAnswers: sessions.reduce((a, s) => a + s.students.reduce((b, st) => b + st.quizAnswered, 0), 0),
        averageParticipation: average(sessions.map((s) => s.averageParticipation)),
        posts: sessions.reduce((a, s) => a + s.posts, 0),
      },
      practice: { students: new Set(todays.filter((p) => p.solved > 0).map((p) => p.member)).size, solved: todays.reduce((a, p) => a + p.solved, 0) },
      unnamedLive: dayUnnamed,
    });
  }

  for (const s of students.values()) {
    for (const c of Object.values(s.byDay)) {
      s.total.quiz += c.quiz;
      s.total.posts += c.posts;
      s.total.practice += c.practice;
      if (c.live) s.total.liveDays += 1;
    }
  }
  const list = [...students.values()].sort((a, b) => Number(b.named) - Number(a.named) || a.name.localeCompare(b.name, 'ko'));
  return { rows, students: list, unnamedLive };
}

/** 그날 기록이 있는 학생들(이름 있는 사람 먼저, 가나다순) */
export function studentsOn(daily: CourseDaily, day: string): ({ name: string; named: boolean } & StudentCell)[] {
  return daily.students.flatMap((s) => (s.byDay[day] ? [{ name: s.name, named: s.named, ...s.byDay[day] }] : []));
}

const weekday =['일', '월', '화', '수', '목', '금', '토'];
/** 2026-12-15 → 12.15 (화) */
export function dayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${m}.${d} (${weekday[w]})`;
}
