// 휴대폰 화면(GAME-344, 2026-12-31 사용자 「모바일은 최소한만 보여주고 다른건 선택적으로 볼수있게」): 세로 640px 이하이거나, 손가락으로 쓰는 낮은 화면(가로로 눕힌 폰)
const QUERY = "(max-width: 640px), (pointer: coarse) and (max-height: 500px)";
export const phoneView = {
  read: (): boolean => window.matchMedia(QUERY).matches,
  /** 서버에서는 늘 컴퓨터 화면 */
  server: (): boolean => false,
  subscribe(fn: () => void): () => void { const m = window.matchMedia(QUERY); m.addEventListener("change", fn); return () => m.removeEventListener("change", fn); },
};
