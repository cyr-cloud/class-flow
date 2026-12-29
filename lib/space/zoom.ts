// 마을 확대·축소 (GAME-47). 스크롤, 두 손가락, 버튼이 같은 값을 바꾼다. 이 브라우저에 기억한다.

export const ZOOM = { min: 0.5, max: 2, step: 0.2 };
const KEY = "classflow:village-zoom";

/** 범위 안으로. 1 근처는 1로 붙여 원래 크기로 돌아오기 쉽게 한다 */
export function clampZoom(z: number, min = ZOOM.min): number {
  if (!Number.isFinite(z)) return 1;
  const v = Math.min(ZOOM.max, Math.max(min, z));
  return Math.abs(v - 1) < 0.03 ? 1 : v;
}

/** 좁은 화면은 지도를 이만큼 줄여 그린다 */
export const viewScale = (width: number): number => (width < 640 ? 0.78 : 1);
/** 가장 많이 줄인 배율: 존 전체가 화면에 들어올 때까지(2026-12-23 「마을 전체를 한눈에 보고싶은데」). 휴대폰은 너무 작아지지 않게 LOWEST에서 멈춘다 */
export const LOWEST = 0.2;
export function fitZoom(seen: { width: number; height: number }, full: { width: number; height: number }): number {
  const fit = Math.min(seen.width / full.width, seen.height / full.height) / viewScale(seen.width);
  return Number.isFinite(fit) && fit > 0 ? Math.min(ZOOM.min, Math.max(LOWEST, fit)) : ZOOM.min;
}

/** 휠 한 번. 마우스(큰 값)와 트랙패드(잘게 나뉜 값)가 비슷하게 느껴지도록 한 번에 바뀌는 양을 막아 둔다 */
export function wheelZoom(z: number, deltaY: number, deltaMode = 0, min = ZOOM.min): number {
  const px = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 400 : 1);
  return clampZoom(z * Math.exp(-Math.max(-120, Math.min(120, px)) * 0.0016), min);
}

export function readZoom(): number {
  try {
    const v = localStorage.getItem(KEY);
    return clampZoom(v == null ? defaultZoom() : Number(v), LOWEST);
  } catch { return 1; }
}
/** 처음 온 사람의 배율. 2026-12-22 「핸드폰 좀더 넓게 보게 화면 줄여줘」: 좁은 화면은 처음부터 줄여서 보여 준다 */
export function defaultZoom(): number {
  if (typeof window === "undefined") return 1;
  return window.innerWidth <= 700 ? PHONE_ZOOM : 1;
}
export const PHONE_ZOOM = 0.7;
export function saveZoom(z: number): void {
  try { if (z === defaultZoom()) localStorage.removeItem(KEY); else localStorage.setItem(KEY, z.toFixed(2)); } catch { /* 기억하지 못해도 된다 */ }
}

/** 확대가 끝났다고 볼 때까지 기다리는 시간(ms) */
export const REBAKE_WAIT = 300;

/**
 * 마을 판을 새 배율로 다시 그려도 되는지. 2026-12-05 「모바일로 축소하니까 엄청 깜빡거린다」:
 * 두 손가락으로 줄이는 동안 배율이 잠깐씩 멈출 때마다 큰 판을 통째로 다시 그려서 휴대폰이 화면을 놓쳤다.
 * 손가락을 뗀 뒤 배율이 잠시 그대로일 때 한 번만 다시 그린다.
 */
export function shouldRebake(z: { want: number; now: number; pinch: boolean; at: number }, t: number): boolean {
  return z.now === z.want && !z.pinch && t - z.at >= REBAKE_WAIT;
}

/**
 * 아이폰 · 아이패드의 브라우저(모두 WebKit)인지. 2026-12-28 「왜 아직도 아이폰에서 확대하면 렉걸리냐고」:
 * WebKit은 transform 배율을 보지 않고 늘 「CSS 크기 × 화면 촘촘함(3배)」으로 그려 둔다(GraphicsLayerCA::updateContentsScale,
 * updateRootRelativeScale은 꺼져 있다). 그래서 줄여 볼수록 보이는 땅이 넓어져 메모리가 배율의 제곱으로 늘고, 한도에 맞추려고
 * 자꾸 새로 그리다 페이지가 꺼졌다. 여기서는 CSS zoom으로 판 자체를 작게 만들어, 그려 둘 크기를 늘 화면 크기 언저리로 묶는다.
 */
export function isAppleTouch(): boolean {
  return typeof navigator !== "undefined" && typeof CSS !== "undefined" && navigator.maxTouchPoints > 1 && CSS.supports("-webkit-touch-callout", "none");
}
/** 이보다 크게는 그려 두지 않는다. 화면이 3배 촘촘해서 더 늘려도 또렷하다 */
export const BAKE_MAX = 1;
/** 판을 줄여 둔 크기(CSS zoom). 손가락이 움직이는 동안에는 그대로 두고 멈춘 뒤 한 번만 바꾼다. 많이 줄일 때만 중간에 한 번씩 작게 바꾼다 */
export function bakeScale(prev: number, z: number, settled: boolean): number {
  if (!(prev > 0) || settled || z < prev * 0.6) return Math.min(BAKE_MAX, z);
  return prev;
}
/** 왼쪽 위가 화면의 (x, y)에 오고 z배로 보이는 변환. CSS zoom은 자기 transform의 px에도 걸리므로 그만큼 나눠 적는다 */
export function bakedTransform(x: number, y: number, z: number, bake: number): string {
  const n = (v: number) => String(Number(v.toFixed(5)));
  return `translate3d(${n(x / bake)}px, ${n(y / bake)}px, 0) scale(${n(z / bake)})`;
}
/** 판을 줄여 두면 WebKit은 그 안의 자리를 zoom으로 나눈 값으로 알려 준다(판이 바뀌면 다시 잰다). 화면 자리로 되돌리는 배수 */
let rectFix = 1;
export function seenRect(el: { getBoundingClientRect(): { left: number; top: number; width: number; height: number } }) {
  const r = el.getBoundingClientRect(), f = rectFix;
  const left = r.left * f, top = r.top * f, width = r.width * f, height = r.height * f;
  return { left, top, width, height, right: left + width, bottom: top + height };
}
/** 판을 바꾼 뒤 실제로 그 자리에 놓였는지 잰다. 'wait'는 아직 못 잰 것, false면 이 브라우저에서는 이 방법을 쓰지 않는다 */
export function checkBake(got: { left: number; width: number }, want: { left: number; width: number }, bake: number): true | false | 'wait' {
  const f = [1, bake].find((v) => Math.abs(got.width * v - want.width) < want.width * 0.02);
  if (f === undefined) return 'wait';
  if (Math.abs(got.left * f - want.left) > 3) { rectFix = 1; return false; }
  rectFix = f; return true;
}
export function resetBake() { rectFix = 1; }
