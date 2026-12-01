// 수업 화면 아래를 걷는 내 캐릭터 (GAME-39)의 규칙.

/** 1초에 걷는 거리(px)와 캐릭터 폭 */
export const STROLL = { speed: 46, size: 84 };
export const CHEERS = ["오늘도 같이 공부하자!", "잘하고 있어!", "모르면 물어봐도 돼!", "조금만 더 힘내자!", "같이 들으니까 좋다!"];

/** 다음에 걸어갈 자리. 너무 짧게 걷지 않고, 띠 밖으로 나가지 않는다 */
export function nextSpot(x: number, width: number, r: number): number {
  const max = Math.max(0, width - STROLL.size);
  const at = Math.min(Math.max(x, 0), max);
  const least = Math.min(80, max / 2);
  // 왼쪽과 오른쪽에서 갈 수 있는 만큼을 이어 붙여 고른다
  const leftRoom = Math.max(0, at - least), rightRoom = Math.max(0, max - at - least);
  if (leftRoom + rightRoom === 0) return Math.round(at >= max / 2 ? 0 : max);
  const pick = r * (leftRoom + rightRoom);
  return Math.round(pick < leftRoom ? pick : at + least + (pick - leftRoom));
}

/** 이 슬라이드에서 걸어도 되는가: 풀 문항이 있으면 비켜 준다 */
export const mayStroll = (slide: { items: readonly unknown[] } | null, started: boolean) => started && !(slide && slide.items.length > 0);

const KEY = "classflow:stroll";
const listeners = new Set<() => void>();
let memory = "";
/** 숨기기를 이 브라우저에 기억한다. 저장소를 못 쓰면 그 화면에서만 */
export const strollStore = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; },
  read() { try { return localStorage.getItem(KEY) ?? memory; } catch { return memory; } },
  server: () => "",
  write(v: "" | "off") {
    memory = v;
    try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* 기억만 못 할 뿐이다 */ }
    listeners.forEach((f) => f());
  },
};
