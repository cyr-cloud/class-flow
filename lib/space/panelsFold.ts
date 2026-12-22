// 마을 왼쪽 패널 접기. 처음(2026-12-22 「다 아이콘 하나로 접을수있게 해줘」)에는 팀 · 오늘 할 일을 한 번에 접었는데,
// 같은 날 「따로따로 접을수있게 해줘」로 패널마다 따로 접는다. 이 브라우저에 기억한다. 처음에는 펼쳐져 있다.
// 예전에 한 번에 접어 둔 사람(OLD_KEY)은 둘 다 접힌 채로 시작한다.
const OLD_KEY = "classflow:village-panels-folded";
export type FoldPanel = "team" | "today";
const keyOf = (p: FoldPanel) => `classflow:village-fold-${p}`;
const listeners = new Set<() => void>();
function readOne(p: FoldPanel): boolean {
  try {
    const v = localStorage.getItem(keyOf(p));
    return v === null ? localStorage.getItem(OLD_KEY) === "1" : v === "1";
  } catch { return false; }
}
// useSyncExternalStore는 같은 값이면 같은 결과를 바라서 문자열로 돌려준다("10" = 팀 접힘 · 오늘 할 일 펼침)
function read(): string { return `${readOne("team") ? 1 : 0}${readOne("today") ? 1 : 0}`; }
export const panelsFold = {
  read,
  server: (): string => "00",
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    const onStorage = (e: StorageEvent) => { if (e.key === OLD_KEY || e.key?.startsWith("classflow:village-fold-")) fn(); };
    window.addEventListener("storage", onStorage);
    return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
  },
  /** read() 값에서 한 패널이 접혔는지 */
  is(state: string, p: FoldPanel): boolean { return state[p === "team" ? 0 : 1] === "1"; },
  set(p: FoldPanel, on: boolean): void {
    try {
      // 예전 한꺼번에 접기 값은 지금 두 패널 값으로 옮기고 지운다
      if (localStorage.getItem(OLD_KEY) !== null) {
        const old = localStorage.getItem(OLD_KEY) === "1";
        for (const q of ["team", "today"] as const) if (localStorage.getItem(keyOf(q)) === null) localStorage.setItem(keyOf(q), old ? "1" : "0");
        localStorage.removeItem(OLD_KEY);
      }
      localStorage.setItem(keyOf(p), on ? "1" : "0");
    } catch { /* 이번 화면에서만 바뀐다 */ }
    listeners.forEach((fn) => fn());
  },
};
