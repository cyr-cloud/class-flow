import 'server-only';
// OX 퀴즈존(GAME-84) DB 함수 부르기. 문제 뽑기·채점·발자국은 DB(ox_open · ox_answer)가 정한다.
import { createUserClient } from '@/lib/supabase/server';
import type { QuizTopic } from '@/lib/quiz/topics';

export type OxOpen = { round: string; statement: string; seconds: number };
export type OxResult = { round: string; answer: boolean; why: string; statement: string; joined: boolean; correct?: boolean; paid?: number; today?: number; late?: boolean; limit?: boolean };

const fail = (error: { code?: string; message: string } | null, fallback: string) => (error?.code === 'P0001' ? error.message : fallback);

export async function oxOpen(round: string, category: QuizTopic): Promise<OxOpen | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('ox_open', { p_round: round, p_category: category });
  if (error || typeof data?.statement !== 'string' || !Number.isInteger(data?.seconds)) return { error: fail(error, '문제를 가져오지 못했어요. 잠시 뒤 다시 해 주세요.') };
  return { round, statement: data.statement, seconds: data.seconds };
}

export async function oxAnswer(round: string, side: boolean | null): Promise<OxResult | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('ox_answer', { p_round: round, p_side: side });
  if (error || typeof data?.answer !== 'boolean') return { error: fail(error, '정답을 가져오지 못했어요.') };
  return data as OxResult;
}
