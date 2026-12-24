// 오피스 「내 과정」 게시판(GAME-285, 2026-12-24 사용자 「오피스 쪽에 내가 참여하고 있는 과정 목록을 보여주는 게시판? 같은거도 하나있음 좋을거같음,
// 바로 눌러서 과정홈 들어가게」). 로그인한 사람이 주강사 · 보조강사 · 운영매니저 · 학생으로 들어가 있는 과정을 한 줄씩.
// 여기는 DB 행 → 게시판 줄로 바꾸는 순수 함수만 둔다(읽기는 courseBoardStore.ts, 본인 것만).
import { coursePath } from './model.ts';

export type BoardRole = 'owner' | 'assistant' | 'manager' | 'student';
export const BOARD_ROLE_LABEL: Record<BoardRole, string> = { owner: '주강사', assistant: '보조강사', manager: '운영매니저', student: '학생' };
const RANK: Record<BoardRole, number> = { owner: 0, assistant: 1, manager: 2, student: 3 };

export type BoardCourse = { id: string; slug: string; title: string; org: string | null; visibility: string; access_key: string | null };
export type BoardDay = { course_id: string; day: string; visible: boolean };
export interface CourseBoardItem { slug: string; title: string; org: string; role: BoardRole; roleLabel: string; href: string; nextDay: string | null; ready: boolean }
export const MAX_BOARD_COURSES = 30;

/** 줄 만들기. 한 과정에 역할이 여럿이면 높은 쪽(주강사 > 보조강사 > 운영매니저 > 학생).
 *  학생에게는 준비 중(draft) 과정을 보이지 않는다. 팀원은 준비 중 과정이면 과정 홈 대신 수업 관리 페이지로.
 *  「링크 있는 사람만」 과정은 열쇠를 붙인다(학생은 그 과정 수업에 계정으로 참여한 사람만 여기 온다).
 *  다음 수업: 오늘 이후 가장 가까운 차시(학생은 보이는 차시만). 다음 수업이 가까운 과정부터, 없으면 이름순 */
export function buildCourseBoard(input: { roles: { courseId: string; role: BoardRole }[]; courses: BoardCourse[]; days: BoardDay[]; today: string }): CourseBoardItem[] {
  const byId = new Map(input.courses.map((c) => [c.id, c]));
  const best = new Map<string, BoardRole>();
  for (const r of input.roles) {
    const old = best.get(r.courseId);
    if (!old || RANK[r.role] < RANK[old]) best.set(r.courseId, r.role);
  }
  const items: CourseBoardItem[] = [];
  for (const [id, role] of best) {
    const c = byId.get(id);
    if (!c) continue;
    const staff = role !== 'student';
    const ready = c.visibility !== 'draft';
    if (!ready && !staff) continue;
    const next = input.days.filter((d) => d.course_id === id && d.day >= input.today && (staff || d.visible)).map((d) => d.day).sort()[0] ?? null;
    items.push({
      slug: c.slug, title: c.title, org: c.org ?? '', role, roleLabel: BOARD_ROLE_LABEL[role],
      href: ready ? coursePath(c.slug, c.visibility === 'unlisted' ? c.access_key : null) : `/me/courses/${encodeURIComponent(c.slug)}`,
      nextDay: next, ready,
    });
  }
  return items
    .sort((a, b) => (a.nextDay ?? '9999').localeCompare(b.nextDay ?? '9999') || a.title.localeCompare(b.title, 'ko'))
    .slice(0, MAX_BOARD_COURSES);
}

/** 다음 수업 한 줄: 2026-12-26 → 「12월 26일(토)」 */
export function nextDayText(day: string | null): string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return '다음 수업 일정 없음';
  const [y, m, d] = day.split('-').map(Number);
  const w = '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `다음 수업 ${m}월 ${d}일(${w})`;
}
