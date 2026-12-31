// 초대 쿠폰 · 친구 초대 (GAL-17). 규칙은 DB 202612311300_invites.sql, 여기는 모양 확인과 문구.
export const INVITE_DAYS = 14, INVITE_MONTHLY = 10;
/** 초대한 사람이 단계마다 받는 발자국(DB invite_pay와 같게) */
export const INVITE_STEP = 100;
export const INVITE_STEPS = [{ key: 'join', when: '친구가 가입하면' }, { key: 'quiz', when: '첫 퀴즈를 맞히면' }, { key: 'level', when: '레벨 2가 되면' }] as const;
const CODE = /^[0-9A-Z가-힣]{2,20}$/;
/** 주소에서 온 코드. 모양이 아니면 null */
export function inviteCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  let s = raw;
  try { s = decodeURIComponent(raw); } catch { return null; }
  s = s.normalize('NFC').trim().toUpperCase();
  return CODE.test(s) ? s : null;
}
export const invitePath = (code: string) => '/invite/' + encodeURIComponent(code);
/** 카톡에 붙여 넣기 좋게 한글 코드는 그대로 둔다 */
export const inviteUrl = (site: string, code: string) => `${site.replace(/\/$/, '')}/invite/${code}`;

export interface InvitePeek { ok: boolean; amount: number; friend: boolean }
export interface MyInvite { code: string; amount: number; joined: number; paid: number; quiz: number; level: number; earned: number; monthPaid: number; used: number | null; fresh: boolean }
export interface AdminCode { code: string; label: string; amount: number; max: number | null; until: string | null; active: boolean; used: number; started: number }
export interface AdminInvites { codes: AdminCode[]; friends: number; inviters: number; friendsStarted: number }
export const inviteMessage = (url: string, amount: number) => `클래스플로우에서 같이 공부하자! 이 링크로 가입하면 발자국 ${amount.toLocaleString()}개를 받아.\n${url}`;
