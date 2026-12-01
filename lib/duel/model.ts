// 마을 퀴즈 대결 (GAME-34). 단답형 한 문제를 먼저 맞힌 사람이 건 발자국을 가져간다. 정답과 승부는 DB가 정한다.
export const DUEL_CATEGORIES = { ai: 'AI', python: '파이썬', data: '데이터', it: 'IT 상식', common: '일반 상식' } as const;
export type DuelCategory = keyof typeof DUEL_CATEGORIES;
export const DUEL_STAKES = [1, 2, 5] as const;
export const isDuelId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);
export const isCategory = (v: unknown): v is DuelCategory => typeof v === 'string' && Object.hasOwn(DUEL_CATEGORIES, v);

interface Base { category: DuelCategory; stake: number; balance: number }
export type DuelState = Base & (
  | { state: 'open' | 'ready'; left: number }
  | { state: 'ask'; question: string; left: number }
  | { state: 'done'; question: string; answer: string; why: string; result: 'win' | 'lose' | 'draw'; moved: number }
  | { state: 'closed' });
/** 마을 서버가 전해 주는 알림 */
export interface DuelNotice { from: string; id: string; what: 'ask' | 'yes' | 'no' | 'end' }
