import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import type { TrainStage } from './trainRules';

// 중세 훈련장 파이썬 단계형 훈련(GAME-88). 문제·채점·발자국은 DB 함수가 정한다. 훈련만의 상한은 없고(2026-12-04~) 마을 전체 하루 1000만 있다. 정답은 DB에만 있다.

export interface TrainProblem { id: string; /** 커리큘럼 장(2026-12-04~). 없으면 한 묶음 */ chapter?: string | null; title: string; story: string; blankCode: string; blankCount: number; lineCode: string; starter: string; expected: string; /** 2·3단계 코드 검사 [[문법 표시, 개수], …](GAME-156) */ checks?: [string, number][]; done: { stage: TrainStage; revealed: boolean; /** 하루 1000에 막혀 아직 못 받음(2026-12-04~) */ owed?: boolean }[] }
export interface Train { today: number; cap: number; bonus: boolean; problems: TrainProblem[] }
export interface TrainResult { correct: boolean; wrong: number[]; gained: number; already: boolean; today: number; cap: number; bonus: boolean }
export type TrainAnswer = { blanks: string[] } | { line: string } | { code: string };

const say = (e: { code?: string; message: string } | null, fallback: string) => (e && (e.code === 'P0001' || e.code === '22023') ? e.message : fallback);

export async function readTrain(): Promise<Train | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('train_list');
    return error || !data ? null : (data as Train);
  } catch {
    return null;
  }
}

/** 1단계는 빈칸 답, 2·3단계는 브라우저에서 돌린 출력 */
export async function submitTrain(problem: string, stage: TrainStage, answer: string[] | { output: string }): Promise<TrainResult | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('train_submit', { p_problem: problem, p_stage: stage, p_answer: answer });
  return error || !data ? { error: say(error, '채점하지 못했어요. 잠시 뒤 다시 해 주세요.') } : (data as TrainResult);
}

export async function revealTrain(problem: string, stage: TrainStage): Promise<TrainAnswer | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('train_reveal', { p_problem: problem, p_stage: stage });
  return error || !data ? { error: say(error, '정답을 불러오지 못했어요. 잠시 뒤 다시 해 주세요.') } : (data as TrainAnswer);
}
