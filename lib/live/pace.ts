// 수업 화면이 언제 다시 물어볼지 정한다 (OPS-04). 화면과 떼어 놓아 시험할 수 있게 한다.

/** 알림을 못 받을 때(예전 방식). MAX를 더 늘리지 않는 이유: 이모지 반응이 5초만 살아 있다 */
export const MIN_WAIT = 700;
export const MAX_WAIT = 2000;
/** 알림이 잘 올 때. 혹시 놓친 것이 있는지 가끔만 확인한다 */
export const IDLE_WAIT = 20000;
/** 수업을 못 찾았을 때(준비 중) */
export const ABSENT_WAIT = 5000;
/** 알림을 놓친 것을 알게 되면 이만큼은 예전 방식으로 묻는다 */
export const BROKEN_FOR = 60000;

/** 알림이 왔을 때 물어보기까지. 서른 명이 한꺼번에 몰리지 않게 조금씩 흩는다 */
export function ringWait(kind: "t" | "s", teacher: boolean, sinceLast: number, random: number): number {
  // 강사가 바꾼 것(슬라이드 넘김)은 바로, 남의 답은 천천히. 강사 화면은 응답을 빨리 봐야 한다
  // 학생 화면은 다른 학생 응답(s)을 조금 늦게 받아도 된다 — 몰려 오는 응답을 더 길게 모아 한 번에 묻게
  // (OPS-07, 2026-12-10 Vercel CPU 한도 초과). 이모지 반응(5초)은 놓치지 않는 만큼만. 강사 넘김(t)·강사 화면은 그대로
  const gap = kind === "t" ? 500 : teacher ? 900 : 3000;
  const scatter = kind === "t" ? 250 : teacher ? 100 : 1000;
  return Math.max(0, gap - sinceLast) + random * scatter;
}

/** 다음에 스스로 물어볼 때까지 */
export function pollWait({ ring, changed, last }: { ring: boolean; changed: boolean; last: number }): number {
  if (ring) return IDLE_WAIT;
  if (changed) return MIN_WAIT;
  return Math.min(Math.max(MIN_WAIT, last > MAX_WAIT ? MAX_WAIT : last) + 700, MAX_WAIT);
}
