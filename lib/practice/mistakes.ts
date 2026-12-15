import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { isMissingPracticeFunction } from './rpc';

// 배움 오솔길 오답 노트(PRAC-17, 2026-12-14 사용자 「틀린 문제만 따로 모아놓는 오답노트 같은 것도 있으면 좋겠어」).
// 채점 API가 결과에 따라 DB 함수 practice_mistake_note를 부른다(틀림·정답 봄·맞힘). 발자국과는 상관없다.
// SQL: docs/sql/20261214_practice_mistakes.sql. 함수가 아직 없으면(운영 적용 전) 조용히 넘어가고 문제는 그대로 풀린다.

export type MistakeEvent = 'wrong' | 'reveal' | 'right';
export interface MistakeRow { problem: string; stage: 1 | 2 | 3; wrong: number; revealed: boolean; lastWrongAt: string; fixedAt: string | null }

export async function noteMistake(problem: string, stage: number, event: MistakeEvent): Promise<void> {
  try {
    const { error } = await (await createUserClient()).rpc('practice_mistake_note', { p_problem: problem, p_stage: stage, p_event: event });
    if (error && !isMissingPracticeFunction(error)) console.warn('[practice] 오답 기록 실패', error.code);
  } catch { /* 기록 못 해도 채점 결과는 보여 준다 */ }
}

/** 내 오답 기록 전부(다시 맞힌 것 포함). 함수가 없으면 null */
export async function listMistakes(): Promise<MistakeRow[] | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('practice_mistake_list');
    return error || !Array.isArray(data) ? null : (data as MistakeRow[]);
  } catch { return null; }
}
