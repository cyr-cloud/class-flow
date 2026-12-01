// 마을 확대·축소 (GAME-47). 스크롤, 두 손가락, 버튼이 같은 값을 바꾼다. 이 브라우저에 기억한다.

export const ZOOM = { min: 0.5, max: 2, step: 0.2 };
const KEY = "classflow:village-zoom";

/** 범위 안으로. 1 근처는 1로 붙여 원래 크기로 돌아오기 쉽게 한다 */
export function clampZoom(z: number): number {
  if (!Number.isFinite(z)) return 1;
  const v = Math.min(ZOOM.max, Math.max(ZOOM.min, z));
  return Math.abs(v - 1) < 0.03 ? 1 : v;
}

/** 휠 한 번. 마우스(큰 값)와 트랙패드(잘게 나뉜 값)가 비슷하게 느껴지도록 한 번에 바뀌는 양을 막아 둔다 */
export function wheelZoom(z: number, deltaY: number, deltaMode = 0): number {
  const px = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1);
  return clampZoom(z * Math.exp(-Math.max(-120, Math.min(120, px)) * 0.0016));
}

export function readZoom(): number {
  try { return clampZoom(Number(localStorage.getItem(KEY) ?? 1)); } catch { return 1; }
}
export function saveZoom(z: number): void {
  try { if (z === 1) localStorage.removeItem(KEY); else localStorage.setItem(KEY, z.toFixed(2)); } catch { /* 기억하지 못해도 된다 */ }
}
