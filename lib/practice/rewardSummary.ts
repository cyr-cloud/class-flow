import 'server-only';
import { listBank } from './bank';
import type { BankStatus } from './bankAward';
import type { PracticeItem, StageDone } from './categories';
import { bankEarn, leftOf, rewardKind, trainEarn, type Earn, type RewardFp } from './reward';
import { PRACTICE_SUBJECTS } from './tree';

// 목록용 발자국 합계(PRAC-18): 과목·카테고리마다 남은 발자국 / 전체. 숫자는 lib/practice/reward.ts가 계산한다.

type Left = { left: number; total: number };
const add = (a: Left | undefined, b: Left | null): Left | undefined => (b ? { left: (a?.left ?? 0) + b.left, total: (a?.total ?? 0) + b.total } : a);

/** 발자국을 받는 기준(오늘 받은 수·한도·2배). 문제은행 상태를 먼저, 없으면 훈련장 현황 */
export const rewardFp = (status: BankStatus | null, train: RewardFp | null): RewardFp | null =>
  status ? { today: status.today, cap: status.cap, bonus: status.bonus } : train;

/** 문제마다 상태: 훈련장은 train_progress, 나머지는 practice_bank_status.earn */
export function earnMap(status: BankStatus | null, trainDone: Record<string, (StageDone & { owed?: boolean })[]>): Earn {
  const out = bankEarn(status?.earn);
  for (const [id, done] of Object.entries(trainDone)) out[id] = trainEarn(done);
  return out;
}

/** 키: 문제은행 과목 id, 파이썬 카테고리는 `py:<카테고리>`. 마을 회원이 아니면 빈 객체 */
export function rewardSummary(items: Pick<PracticeItem, 'id' | 'category' | 'locked' | 'source'>[], earn: Earn, fp: RewardFp | null, fixBonus = false): Record<string, Left> {
  const out: Record<string, Left> = {};
  if (!fp || fp.cap <= 0) return out;
  for (const x of items) {
    if (x.locked) continue;
    const key = `py:${x.category}`;
    const v = add(out[key], x.source === 'fix' ? leftOf('write', earn[x.id], fp, fixBonus) : leftOf('steps', earn[x.id], fp, x.source === 'train'));
    if (v) out[key] = v;
  }
  for (const s of PRACTICE_SUBJECTS) {
    if (s.kind !== 'bank') continue;
    let v: Left | undefined;
    for (const b of listBank(s.id)) v = add(v, leftOf(rewardKind(b.kind), earn[b.id], fp));
    if (v) out[s.id] = v;
  }
  return out;
}
