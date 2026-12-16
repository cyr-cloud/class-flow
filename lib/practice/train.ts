import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { checkGame } from '@/lib/auth/game';
import { readTrain, revealTrain, submitTrain, type Train, type TrainAnswer, type TrainResult } from '@/lib/space/train';
import type { TrainStage } from '@/lib/space/trainRules';
import { isMissingPracticeFunction } from './rpc';

// 새 함수가 아직 없을 때만 기존 RPC를 사용한다. 권한·통신 오류는 우회하지 않는다.
// legacyAllowed는 약속으로 받아도 된다 — 자격 확인과 목록 읽기를 함께 보내려고(PRAC-26)
export async function readPracticeTrain(legacyAllowed: boolean | Promise<boolean>): Promise<Train | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('practice_train_list');
  if (isMissingPracticeFunction(error)) return (await legacyAllowed) ? readTrain() : null;
  if (error) throw new Error('훈련장 문제를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.');
  return data as Train | null;
}

type Failure = { error: string };
export async function practiceTrainAction(
  action: 'submit' | 'reveal', problem: string, stage: TrainStage, answer?: string[] | { output: string },
): Promise<TrainResult | TrainAnswer | Failure> {
  const client = await createUserClient();
  const args = { p_problem: problem, p_stage: stage, ...(action === 'submit' ? { p_answer: answer } : {}) };
  const { data, error } = await client.rpc(`practice_train_${action}`, args);
  if (isMissingPracticeFunction(error)) {
    const me = await checkGame({ readOnly: false });
    if (!me.open) return { error: '훈련장 문제 공개를 준비 중이에요. 자료실 문제부터 풀어 주세요.' };
    return action === 'reveal' ? revealTrain(problem, stage) : submitTrain(problem, stage, answer!);
  }
  if (error || !data) return { error: error && (error.code === '22023' || error.code === 'P0001') ? error.message : '처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.' };
  return data as TrainResult | TrainAnswer;
}
