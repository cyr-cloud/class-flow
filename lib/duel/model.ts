// 마을 퀴즈 대결 (GAME-34). 단답형 한 문제를 먼저 맞힌 사람이 건 발자국을 가져간다. 정답과 승부는 DB가 정한다.
import type { QuizTopic } from '@/lib/quiz/topics';

export const DUEL_STAKES = [1, 2, 5] as const;
export const isDuelId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);

interface Base { /** 퀴즈 대결 · 타격 대결(GAME-103) */ mode?: 'quiz' | 'strike'; category: QuizTopic; stake: number; balance: number }
export type DuelState = Base & (
  | { state: 'open' | 'ready'; left: number }
  | { state: 'ask'; question: string; left: number; /** 기권함 */ quit: boolean; youQuit: boolean }
  | { state: 'done'; mode?: 'quiz'; question: string; answer: string; why: string; result: 'win' | 'lose' | 'draw'; moved: number; /** 기권한 사람 */ gave: 'me' | 'you' | 'both' | null; mine: string[]; yours: string[] }
  | { state: 'closed' }
  // 타격 대결: 10초 겨루기 → 결과 정리 → 끝(때린 수)
  | { state: 'strike'; left: number; quit: boolean; youQuit: boolean }
  | { state: 'counting' }
  | { state: 'done'; mode: 'strike'; result: 'win' | 'lose' | 'draw'; moved: number; gave: 'me' | 'you' | 'both' | null; hits: number | null; youHits: number | null });
/** 마을 서버가 전해 주는 알림 */
export interface DuelNotice { from: string; id: string; what: 'ask' | 'yes' | 'no' | /** 발자국이 모자라 받을 수 없음 */ 'poor' | 'end' }
