// 마을 왼쪽 패널(팀 · 오늘 할 일) 한 번에 접기(2026-12-22 사용자 「다 아이콘 하나로 접을수있게 해줘」 「패널이 많아질수록 화면이 가려지니까」).
// 이 브라우저에 기억한다. 처음에는 펼쳐져 있다.
const KEY = "classflow:village-panels-folded";
const listeners = new Set<() => void>();
function read(): boolean {
  try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
}
export const panelsFold = {
  read,
  server: (): boolean => false,
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) fn(); };
    window.addEventListener("storage", onStorage);
    return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
  },
  set(on: boolean): void {
    try { if (on) localStorage.setItem(KEY, "1"); else localStorage.removeItem(KEY); } catch { /* 이번 화면에서만 바뀐다 */ }
    listeners.forEach((fn) => fn());
  },
};
