// 마을 「간단히 보기」(GAME-249). 2026-12-22 사용자 「폰에서 접속할때는 옆에 너무 뭐가 많아서 불편하더라,
// 화면 간소화시켜줘, 패널들 다 꺼버릴수있게」. 켜면 팀 카드·인원 칩·정령 도구·미니맵·꼬마 AI 시계를 숨기고 아래 판을 💬 하나로 접는다.
// 이 브라우저에 기억한다. 처음에는 꺼져 있다(누르기 전에는 보이는 것이 바뀌지 않는다).

const KEY = "classflow:village-simple";
const listeners = new Set<() => void>();

function read(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}

export const simpleView = {
  read,
  /** 서버에서는 늘 꺼짐 */
  server: (): boolean => false,
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) fn(); };
    window.addEventListener("storage", onStorage);
    return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
  },
  set(on: boolean): void {
    try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* 기억하지 못해도 이번 화면에서는 바뀐다 */ }
    listeners.forEach((fn) => fn());
  },
};
