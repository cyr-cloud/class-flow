// 진행권 가져오기(CLS-76) 규칙. 저장소와 떼어 놓아 시험할 수 있게 한다.
// 2026-12-10 사용자 「왜 이전/다음장도 안넘어가?」 「공개강의 누르면 암거도 안되는거맞아?」 → 「그렇게 만들어」:
// 강사 열쇠는 수업을 연 브라우저에만 있어, 같은 사람이 다른 창·기기에서 열면 아무것도 바꿀 수 없었다.
// 로그인한 관리자, 또는 이 수업이 붙은 과정의 주인 강사만 그 창으로 열쇠를 받아 간다.

export interface ClaimWho { access: string; userId: string | null; roles: readonly string[] }

export function mayClaim(who: ClaimWho, courseOwners: readonly (string | null)[]): boolean {
  if (!who.userId) return false;
  if (who.access === 'admin') return true;
  return who.roles.includes('instructor') && courseOwners.includes(who.userId);
}
