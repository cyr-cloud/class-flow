import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { isMissingPracticeFunction } from './rpc';

// 배움 오솔길 발자국(PRAC-11, 2026-12-14 사용자 카드 「훈련장 규칙대로 구현」). 훈련장 밖 문제(문제은행·새싹·자료실 파이썬 기초)도
// 맞히면 DB 함수 practice_bank_submit이 정답 키로 다시 채점해 발자국을 준다: 고르기·빈칸 1개(고르기는 처음 한 번에 맞혔을 때만),
// 코드 단계 2/4/8개, 마을 자격 없는 회원·정답 본 단계는 0, 훈련장과 하루 1000 공유. SQL: docs/sql/20261214_practice_bank_footprints.sql
// DB에 함수가 아직 없으면(운영 적용 전) 발자국 없이 지금처럼 풀린다.

export type BankFootprints = { gained: number; already: boolean; order: boolean; today: number; cap: number; bonus: boolean };
export type BankStatus = { today: number; cap: number; bonus: boolean; done: { problem: string; stage: number; revealed: boolean }[];
  /** 문제·단계마다 발자국 상태(PRAC-18, docs/sql/20261214_practice_bank_status_earn.sql). 운영 적용 전에는 없다 */
  earn?: { problem: string; stage: number; state: string }[] };

export async function awardBank(problem: string, stage: number, answer: unknown): Promise<BankFootprints | null> {
  try {
    const { data, error } = await (await createUserClient()).rpc('practice_bank_submit', { p_problem: problem, p_stage: stage, p_answer: answer });
    if (error || !data) {
      if (!isMissingPracticeFunction(error)) console.warn('[practice] 발자국 처리 실패', error?.code);
      return null;
    }
    return data as BankFootprints & { correct: boolean };
  } catch { return null; }
}

export async function revealBankAward(problem: string, stage: number): Promise<void> {
  try {
    const { error } = await (await createUserClient()).rpc('practice_bank_reveal', { p_problem: problem, p_stage: stage });
    if (error && !isMissingPracticeFunction(error)) console.warn('[practice] 정답 보기 기록 실패', error.code);
  } catch { /* 기록 못 해도 정답은 보여 준다 */ }
}

/** 오늘 받은 발자국·한도·2배, 계정에 남은 진도(맞힘·정답 봄). 함수가 없으면 null */
export async function bankStatus(): Promise<BankStatus | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('practice_bank_status');
    return error || !data ? null : (data as BankStatus);
  } catch { return null; }
}
