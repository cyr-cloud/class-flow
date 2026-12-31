// 상단 두 번째 줄 탭과 마이페이지 학생·강사 구역이 같이 쓰는 메뉴 목록(2026-12-14 사용자 「강사일 때 나오는 탭, 학생일 때 나오는 탭」 「계속 추가될 것 같은데 기능이」).
// 기능이 늘면 여기 한 줄만 더한다. 화면 코드는 이 배열만 읽는다.

export type NavRole = 'student' | 'teacher';

export interface NavCtx {
  /** 마지막으로 연 수업 코드(없으면 빈 문자열) */
  session: string;
  /** 캐릭터·마을을 쓸 수 있는가 */
  game: boolean;
}

export interface NavTab {
  id: string;
  label: string;
  /** 마이페이지 카드에 쓰는 한 줄 설명 */
  blurb: string;
  href: (c: NavCtx) => string;
  /** 지금 경로가 이 탭인가 */
  match: (pathname: string) => boolean;
  /** 보여 줄 조건(없으면 항상) */
  show?: (c: NavCtx) => boolean;
}

export const NAV_TABS: Record<NavRole, readonly NavTab[]> = {
  student: [
    { id: 'about', label: '클래스플로우란?', blurb: '기능과 사용법 한눈에 보기', href: () => '/about', match: (p) => p.startsWith('/about') },
    { id: 'room', label: '내 강의실', blurb: '듣는 강의와 차시, 실습 결과', href: () => '/me#my-room', match: (p) => p === '/me' || p.startsWith('/courses/') },
    { id: 'practice', label: '배움 오솔길', blurb: '읽고, 풀고, 한 걸음씩 — 단원 이론과 문제', href: () => '/practice', match: (p) => p.startsWith('/practice') },
    { id: 'launch', label: '서비스 발사대', blurb: '우리가 만든 서비스를 써 보고 후기 나누기', href: () => '/launch', match: (p) => p.startsWith('/launch') },
    { id: 'live', label: '수업 참여', blurb: '마지막으로 들어간 실시간 수업', href: (c) => `/student/${c.session}`, match: (p) => p.startsWith('/student/'), show: (c) => !!c.session },
    { id: 'village', label: '마을', blurb: '캐릭터와 같이 공부하는 마을', href: () => '/space', match: (p) => p.startsWith('/space'), show: (c) => c.game },
  ],
  teacher: [
    { id: 'about', label: '클래스플로우란?', blurb: '기능과 사용법 한눈에 보기', href: () => '/about', match: (p) => p.startsWith('/about') },
    { id: 'courses', label: '내 수업', blurb: '내가 만든 수업과 차시', href: () => '/me#my-courses', match: (p) => p === '/me' || p.startsWith('/me/courses/') && !p.startsWith('/me/courses/new') },
    { id: 'new', label: '새 수업', blurb: '수업을 새로 만들기', href: () => '/me/courses/new', match: (p) => p.startsWith('/me/courses/new') },
    { id: 'live', label: '강의 진행', blurb: '마지막으로 연 수업의 강사 화면', href: (c) => `/teacher/${c.session}`, match: (p) => p.startsWith('/teacher/'), show: (c) => !!c.session },
    { id: 'launch', label: '서비스 발사대', blurb: '우리가 만든 서비스를 써 보고 후기 나누기', href: () => '/launch', match: (p) => p.startsWith('/launch') },
    { id: 'village', label: '마을', blurb: '캐릭터와 같이 공부하는 마을', href: () => '/space', match: (p) => p.startsWith('/space'), show: (c) => c.game },
  ],
};

export const navTabs = (role: NavRole, c: NavCtx) => NAV_TABS[role].filter((t) => !t.show || t.show(c));

/** 경로만 보고 정해지는 모드. 정해지지 않으면 null(강사는 마지막 선택을 따른다) */
export function roleOfPath(pathname: string): NavRole | null {
  if (/^\/(teacher|me\/courses)(\/|$)/.test(pathname)) return 'teacher';
  // 마을은 강사·학생 모두 들어가므로 정하지 않는다(2026-12-14 「강사도 마을 들어가는데」)
  if (/^\/(student|practice)(\/|$)/.test(pathname)) return 'student';
  return null;
}
