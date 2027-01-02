// 배움 오솔길 문제마다 받을 발자국(PRAC-18, 2026-12-14 사용자 「각 문제마다 몇 발자국을 주는 건지 정확히 표시해주면 좋겠어」).
// 표시 숫자는 이 파일 하나에서만 계산한다. 규칙은 DB 함수와 같다:
//   고르기·순서·짝맞추기 1개(고르기는 처음 한 번에 맞혔을 때만) · 단답형 2개 · 코드 단계 2/4/8(train_reward, lib/space/trainRules.ts)
//   중세 캐릭터 2배는 파이썬 훈련 문제와, 2배 SQL을 적용한 뒤에는 파이썬 기초의 코드 고치기 문제만(PRAC-30, PRAC-48, 2026-12-16 사용자 「파이썬 훈련장 외에는 두 배 안 되도록」) · 정답 본 단계 0 · 마을 회원이 아니면 0 · 하루 1000을 넘으면 남은 만큼만(docs/sql/20261214_practice_bank_footprints.sql)
// 상태(earn)는 서버가 준다: 문제은행·자료실은 practice_bank_status의 earn, 훈련장은 train_progress(done·owed).

/** write = 직접 쓰는 단답형(PRAC-45, 2026-12-24 사용자 「단답형이면 2발자국 주는게 나을듯」) */
export type RewardKind = 'single' | 'write' | 'steps';
// 코드 고치기(fix, PRAC-48)는 단계가 하나이고 정답 키가 1단계 output이라 DB train_reward(1) = 2개. 단답형과 같은 숫자라 write로 센다(2배가 붙으면 4개)
export const rewardKind = (kind: string): RewardKind => (kind === 'steps' ? 'steps' : kind === 'fill' || kind === 'fix' ? 'write' : 'single');
export type EarnState = 'got' | 'revealed' | 'lost' | 'solved';
export type StageEarn = Partial<Record<1 | 2 | 3, EarnState>>;
export type Earn = Record<string, StageEarn>;
export interface RewardFp { today: number; cap: number; bonus: boolean }

/** 2배를 받을 수 있는 문제인가: 파이썬 훈련 문제(TR-xxx)와 파이썬 기초의 코드 고치기 문제. 문제은행, 자료실, 프롬프트 과목은 1배(DB practice_bank_submit도 같다).
 * 코드 고치기는 DB에 2배 SQL(docs/sql/20270103_practice_fix_bonus.sql)을 적용한 뒤에만 부르는 쪽이 true를 넘긴다(lib/practice/bank.ts PY_FIX_BONUS) */
export const doubles = (train: boolean) => train;
/** 이 문제에 2배가 붙나: 대표 캐릭터가 중세 왕국 캐릭터(fp.bonus)이고 훈련 문제일 때 */
export const bonusFor = (fp: RewardFp | null | undefined, train: boolean) => !!fp && fp.cap > 0 && fp.bonus && doubles(train);

/** 단계마다 기본 발자국. DB train_reward(1·2·3단계 = 2·4·8)와 고르기·빈칸 1 */
export const CODE_REWARD = { 1: 2, 2: 4, 3: 8 } as const;
export const SINGLE_REWARD = 1;
export const WRITE_REWARD = 2;

export function baseStages(kind: RewardKind): { stage: 1 | 2 | 3; base: number }[] {
  return kind !== 'steps' ? [{ stage: 1, base: kind === 'write' ? WRITE_REWARD : SINGLE_REWARD }] : ([1, 2, 3] as const).map((s) => ({ stage: s, base: CODE_REWARD[s] }));
}

export interface RewardStage { stage: 1 | 2 | 3; base: number; amount: number; state: EarnState | null; label: string }
export interface Reward {
  /** 마을 회원(발자국을 받는 사람)인가. 아니면 숫자는 「받을 수 있었던 개수」 */
  eligible: boolean; bonus: boolean; stages: RewardStage[];
  /** 2배를 적용한 전체 · 아직 받을 수 있는 것 · 오늘 한도로 실제 받을 수 있는 것 */
  total: number; left: number; capLeft: number; capped: boolean;
}

export const stateLabel = (s: EarnState) =>
  s === 'got' ? '받음'
  : s === 'revealed' ? '정답을 봐서 0'
  : s === 'lost' ? '첫 시도에만 지급, 0'
  : '풀었지만 0';

/** 문제 하나의 발자국. fp가 없으면(DB 함수 없음) null */
export function rewardOf(kind: RewardKind, earn: StageEarn | undefined, fp: RewardFp | null | undefined, train = false): Reward | null {
  if (!fp) return null;
  const eligible = fp.cap > 0;
  const bonus = bonusFor(fp, train);
  const stages = baseStages(kind).map(({ stage, base }) => {
    const amount = base * (bonus ? 2 : 1);
    const state = earn?.[stage] ?? null;
    return { stage, base, amount, state, label: state ? stateLabel(state) : String(amount) };
  });
  const total = stages.reduce((n, s) => n + s.amount, 0);
  // 'solved'(한도·자격 때문에 0)는 다시 맞히면 받을 수 있다(DB had 조건). 회원이 아닐 때 푼 것은 회원이 돼도 0
  const left = stages.reduce((n, s) => n + (!s.state || (s.state === 'solved' && eligible) ? s.amount : 0), 0);
  const room = Math.max(0, fp.cap - fp.today);
  const capLeft = eligible ? Math.min(left, room) : 0;
  return { eligible, bonus, stages, total, left, capLeft, capped: eligible && capLeft < left };
}

/** 목록용: 남은 발자국 / 전체(2배 적용). 마을 회원이 아니면 null */
export function leftOf(kind: RewardKind, earn: StageEarn | undefined, fp: RewardFp | null | undefined, train = false): { left: number; total: number } | null {
  const r = rewardOf(kind, earn, fp ? { ...fp, today: 0 } : fp, train);
  return r && r.eligible ? { left: r.left, total: r.total } : null;
}

/** 훈련장 진도(train_progress) → 상태. 정답 봄 = revealed, 한도로 못 받음(owed) = solved, 나머지 = got */
export function trainEarn(done: { stage: number; revealed: boolean; owed?: boolean }[] | undefined): StageEarn {
  const out: StageEarn = {};
  for (const d of done ?? []) if (d.stage === 1 || d.stage === 2 || d.stage === 3) out[d.stage] = d.revealed ? 'revealed' : d.owed ? 'solved' : 'got';
  return out;
}

/** practice_bank_status의 earn 목록 → 문제별 상태 */
export function bankEarn(list: { problem: string; stage: number; state: string }[] | undefined): Earn {
  const out: Earn = {};
  for (const e of list ?? []) {
    if ((e.stage !== 1 && e.stage !== 2 && e.stage !== 3) || !['got', 'revealed', 'lost', 'solved'].includes(e.state)) continue;
    (out[e.problem] ??= {})[e.stage] = e.state as EarnState;
  }
  return out;
}

/** 이 탭에서 방금 채점한 결과를 상태에 얹는다(새로고침 없이 표시가 바뀌게) */
export function earnAfter(prev: StageEarn, stage: 1 | 2 | 3, r: { correct: boolean; gained?: number; already?: boolean } | 'reveal', firstTryOnly = false): StageEarn {
  if (prev[stage] === 'got') return prev;
  if (r === 'reveal') return prev[stage] ? prev : { ...prev, [stage]: 'revealed' };
  if (!r.correct) return firstTryOnly && !prev[stage] ? { ...prev, [stage]: 'lost' } : prev; // 고르기만 첫 시도에 틀리면 0
  if ((r.gained ?? 0) > 0) return { ...prev, [stage]: 'got' };
  return prev[stage] ? prev : { ...prev, [stage]: 'solved' };
}
