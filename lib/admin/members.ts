// 관리자 가입자 목록 (ADM-04). DB 함수 admin_members가 준 줄을 화면용으로 바꾼다.

export interface MemberRow {
  id: string; nickname: string | null; email: string | null; providers: string[]; joined_at: string | null; account_at: string; last_seen_at: string | null;
  roles: string[]; posts: number; characters: number; /** 공부 경험치(레벨 계산용, DB 0024) */ xp: number; /** 보유 발자국 = 장부 합계(DB 0039). DB가 아직 예전이면 없다 */ footprints?: number; open_reports: number; reports: number;
  banned: boolean; banned_until: string | null; ban_reason: string | null; total: number;
}

export const MEMBER_PAGE = 30;
const PROVIDERS: Record<string, string> = { email: '이메일', google: '구글', 'custom:naver': '네이버' };
const ROLES: Record<string, string> = { admin: '관리자', instructor: '강사', operator: '운영' };

export const providerText = (list: string[]) => list.map((p) => PROVIDERS[p] ?? p).join(' · ') || '알 수 없음';
/** 학생은 기본이라 적지 않는다 */
export const roleText = (list: string[]) => list.flatMap((r) => (ROLES[r] ? [ROLES[r]] : []));

/** 주소의 ?page. 이상하면 1쪽 */
export function pageNumber(raw: unknown): number {
  const n = typeof raw === 'string' && /^[0-9]{1,4}$/.test(raw) ? Number(raw) : 1;
  return Math.max(1, n);
}
export const MEMBER_FILTERS = [['all', '전체'], ['reported', '신고된 사람'], ['banned', '정지 중']] as const;
export type MemberFilter = (typeof MEMBER_FILTERS)[number][0];
export const memberFilter = (raw: unknown): MemberFilter => MEMBER_FILTERS.find(([key]) => key === raw)?.[0] ?? 'all';
export const searchText = (raw: unknown) => (typeof raw === 'string' ? raw.trim().slice(0, 60) : '');
/** 정렬(2026-12-03 사용자 요청). DB 함수 admin_members의 p_sort와 같은 값. recent는 예전 순서(가입 최근 순) */
export const MEMBER_SORTS = [['recent', '가입 최근 순'], ['posts', '결과물 많은 순'], ['level', '레벨 높은 순'], ['characters', '캐릭터 많은 순'], ['footprints', '발자국 많은 순']] as const;
export type MemberSort = (typeof MEMBER_SORTS)[number][0];
export const memberSort = (raw: unknown): MemberSort => MEMBER_SORTS.find(([key]) => key === raw)?.[0] ?? 'recent';
export function memberLink(q: string, page: number, filter: MemberFilter = 'all', sort: MemberSort = 'recent'): string {
  const params = new URLSearchParams({ ...(q ? { q } : {}), ...(filter !== 'all' ? { filter } : {}), ...(sort !== 'recent' ? { sort } : {}), ...(page > 1 ? { page: String(page) } : {}) }).toString();
  return '/admin/members' + (params && `?${params}`);
}
