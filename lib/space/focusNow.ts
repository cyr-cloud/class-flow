// 지금 하고 있는 집중(GAME-155, 2026-12-11 사용자 「파이썬 훈련장처럼 별도의 페이지에서 문제를 풀때도 집중 모드를 만들어달라는 의견」
// 「타이머 켜놓고 공부할수 있도록」 → 「기록만 연결」).
// 마을과 훈련장은 다른 탭에 함께 열려 있을 수 있다. 한 사람의 집중이 두 번 기록되지 않도록, 지금 기록 중인 집중을
// 이 브라우저(localStorage)에 하나만 적어 둔다. 기록은 둘 다 같은 /api/space/focus(명예의 전당 집중왕)로 간다.

export const FOCUS_NOW = "cf-focus-now";
export type FocusFrom = "village" | "train";
export interface FocusNow { since: number; minutes: 25 | 50; from: FocusFrom }

/** 적힌 글자를 믿을 만한 모양으로만 읽는다. 끝난 집중은 없는 것으로 본다 */
export function parseFocusNow(raw: string | null, now: number): FocusNow | null {
  try {
    const v = JSON.parse(raw ?? "null");
    if (!v || !Number.isFinite(v.since) || (v.minutes !== 25 && v.minutes !== 50) || (v.from !== "village" && v.from !== "train")) return null;
    if (v.since > now + 60_000 || now >= v.since + v.minutes * 60_000) return null;
    return { since: v.since, minutes: v.minutes, from: v.from };
  } catch { return null; }
}

/** 남은 시간(밀리초, 0 이상) */
export const focusLeft = (f: FocusNow, now: number) => Math.max(0, f.since + f.minutes * 60_000 - now);

/** 남은 시간 글자 — 18:05 */
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function readFocusNow(now = Date.now()): FocusNow | null {
  try { return parseFocusNow(localStorage.getItem(FOCUS_NOW), now); } catch { return null; }
}
export function writeFocusNow(f: FocusNow) {
  try { localStorage.setItem(FOCUS_NOW, JSON.stringify(f)); } catch { /* 저장이 막힌 브라우저 — 탭 사이 연결만 빠진다 */ }
}
/** 내가 적은 것만 지운다(다른 탭의 집중을 지우지 않게) */
export function clearFocusNow(from: FocusFrom) {
  try {
    const v = JSON.parse(localStorage.getItem(FOCUS_NOW) ?? "null");
    if (!v || v.from === from) localStorage.removeItem(FOCUS_NOW);
  } catch { /* 위와 같다 */ }
}
