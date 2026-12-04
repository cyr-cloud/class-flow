// 중세 훈련장 파이썬 단계형 훈련(GAME-88) 규칙. DB 함수(train_reward · train_daily_cap)와 같은 값이다.
export const TRAIN_STAGES = [
  { stage: 1, name: '빈칸 채우기', reward: 2 },
  { stage: 2, name: '한 줄 쓰기', reward: 4 },
  { stage: 3, name: '코드 전부 쓰기', reward: 8 },
] as const;
export type TrainStage = 1 | 2 | 3;
/** 훈련만의 상한(30)은 2026-12-04에 없앴다. 마을 전체 하루 발자국 1000(DB 0030)만 남는다 */
export const TRAIN_DAILY_CAP = 1000;
/** 마을 훈련장 무기 거치대 앞(중세 왕국 지도 lib/space/medieval.ts의 rack 4200,660) */
export const TRAIN_STAND = { x: 4200, y: 760 };
export const nearTrain = (p: { x: number; y: number }) => Math.hypot(p.x - TRAIN_STAND.x, p.y - TRAIN_STAND.y) < 190;
/** 문제 칸 [[1]] [[2]] … 을 글과 빈칸으로 나눈다 */
export function splitBlanks(code: string): (string | number)[] {
  return code.split(/\[\[(\d+)\]\]/).map((s, i) => (i % 2 ? Number(s) : s));
}
