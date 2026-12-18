// 집 출입(GAME-222, 2026-12-18 사용자 「집 접속시 초대할 사람 필터링 하는 기능도 있음 좋겠어, 기본값은 누구나 출입가능이고,
// 집안에서 나만, 초대받은 사람만 변경 가능하도록」). 화면과 API가 같이 쓰는 값. 서명은 houseEntryTicket.ts(서버 전용)

export type EntryMode = 'all' | 'me' | 'invited';
export const ENTRY_MODES: readonly EntryMode[] = ['all', 'me', 'invited'];
export const isEntryMode = (v: unknown): v is EntryMode => typeof v === 'string' && (ENTRY_MODES as readonly string[]).includes(v);
export const ENTRY_LABEL: Record<EntryMode, string> = { all: '누구나', me: '나만', invited: '초대받은 사람만' };
export const ENTRY_HINT: Record<EntryMode, string> = {
  all: '마을의 누구나 문 앞에서 들어올 수 있어요.',
  me: '나 말고는 아무도 들어올 수 없어요.',
  invited: '초대한 사람과 내 팀원만 들어올 수 있어요.',
};
export const INVITE_MAX = 30;

export type Guest = { id: string; name: string };
/** house_entry 응답. 집주인이면 invites도 온다 */
export type HouseEntry = { ok: boolean; mine: boolean; mode: EntryMode; invites: Guest[]; why?: string };

export function readHouseEntry(v: unknown): HouseEntry | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const invites = Array.isArray(o.invites) ? o.invites.filter((g): g is Guest => !!g && typeof (g as Guest).id === 'string' && typeof (g as Guest).name === 'string') : [];
  return { ok: o.ok === true, mine: o.mine === true, mode: isEntryMode(o.mode) ? o.mode : 'all', invites, ...(typeof o.why === 'string' ? { why: o.why } : {}) };
}

/** 못 들어갈 때 보여 줄 말 */
export const entryRefusal = (e: HouseEntry | null): string =>
  e?.why === 'empty' ? '아무도 살지 않는 집이에요.' : e?.mode === 'me' ? '🔒 집주인만 들어갈 수 있는 집이에요.' : e?.mode === 'invited' ? '🔒 초대받은 사람만 들어갈 수 있는 집이에요.' : '이 집에 들어갈 수 없어요.';
