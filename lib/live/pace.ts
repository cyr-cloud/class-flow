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

// ── OPS-08 (2026-12-13) 열어 둔 탭이 Upstash 월 한도(명령 50만 · 전송 10GB)를 다 썼다 ──
// 읽기 600,607 · 쓰기 8,798 — 수업을 한 양이 아니라, 아무도 안 보는 화면이 계속 물은 양이었다.

/** 오류가 이어질 때 가장 길게 기다리는 시간 */
export const ERROR_MAX = 60000;
/** 오류가 이어지면 2초 → 4초 → 8초 … 최대 1분. 서버가 막혔을 때 2초마다 두드리지 않는다 */
export function errorWait(fails: number): number {
  return Math.min(MAX_WAIT * 2 ** Math.min(Math.max(0, fails - 1), 10), ERROR_MAX);
}

/** 이만큼 아무것도 안 바뀌면 조용한 수업으로 본다(쉬는 시간 · 끝난 수업 · 복습 화면) */
export const QUIET_AFTER = 30 * 60000;
/** 조용한 수업: 알림이 없으면 10초, 알림이 있으면 1분마다 */
export const QUIET_WAIT = 10000;
/** 이만큼 안 바뀌면 끝난 수업으로 본다 */
export const SLEEP_AFTER = 2 * 60 * 60000;
export const SLEEP_WAIT = 60000;
/** 가려진 탭: 강사 화면은 1분, 학생 화면은 5분마다. 돌아오면 바로 묻는다 */
export const HIDDEN_TEACHER_WAIT = 60000;
export const HIDDEN_STUDENT_WAIT = 5 * 60000;

/**
 * 방금 정한 간격(wait)을, 아무도 안 보거나 오래 안 바뀐 화면이면 늘린다. 줄이지는 않는다.
 * 바뀌는 순간(quietFor가 0으로 돌아옴)과 탭으로 돌아오는 순간에는 원래 빠르기로 돌아간다.
 */
export function restWait(wait: number, { hidden, teacher, ring, quietFor }: { hidden: boolean; teacher: boolean; ring: boolean; quietFor: number }): number {
  let rest = wait;
  if (quietFor >= SLEEP_AFTER) rest = Math.max(rest, SLEEP_WAIT);
  else if (quietFor >= QUIET_AFTER) rest = Math.max(rest, ring ? SLEEP_WAIT : QUIET_WAIT);
  if (hidden) rest = Math.max(rest, teacher ? HIDDEN_TEACHER_WAIT : HIDDEN_STUDENT_WAIT);
  return rest;
}
