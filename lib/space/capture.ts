// 마을 사진 찍기 (GAME-93, 2026-12-05 사용자 결정 「화면 그대로 다」). 지금 보이는 마을 화면(사람·이름표·말풍선 포함)을 그림 한 장으로.
// 단추·채팅 같은 화면 위 도구는 빼고 마을 바닥(world) 안만 찍는다. 전광판 유튜브 화면은 다른 사이트라 찍히지 않는다.
// 그림은 Supabase 서명 주소(다른 출처)라 라이브러리가 fetch로 다시 받아 넣는다.
//
// 모바일(아이폰) 고침(2026-12-06 사용자 「카메라 눌렀더니 모래시계가 되고 사진이 안 찍히지」):
// 아이폰 브라우저는 모두 사파리 엔진이라, 라이브러리가 그림 하나마다 「다시 그리기 대기」를 쌓는다(그림 수 × 100ms + 그림 수²/2 ms).
// 마을 전체 그림을 다 넣으면 1분 넘게 모래시계만 돈다. 그래서
// 1) 화면 밖에 있는 맨 끝 요소(그림·장식)는 빼고 2) 대기 간격을 줄이고 3) 20초가 넘으면 그만두고 안내한다.

/** 긴 변 1600px 안으로 */
export const PHOTO_EDGE = 1600;
/** 이 시간이 넘으면 찍기를 그만두고 다시 해 달라고 안내한다 */
export const SHOOT_LIMIT_MS = 20000;

/** 화면(view)과 겹치지 않는 맨 끝 요소인지. 자식이 있는 묶음은 자식이 화면 안으로 튀어나올 수 있어 남긴다 */
export function offscreenLeaf(el: { childElementCount: number; getBoundingClientRect(): { left: number; top: number; right: number; bottom: number; width: number; height: number } }, box: { left: number; top: number; right: number; bottom: number }): boolean {
  if (el.childElementCount > 0) return false;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return false;
  return r.right < box.left || r.left > box.right || r.bottom < box.top || r.top > box.bottom;
}

/** 이 브라우저가 webp로 저장할 수 있는지(아이폰 사파리는 못 해서 jpeg로) */
function webpOk(): boolean {
  try { const c = document.createElement("canvas"); c.width = c.height = 1; return c.toDataURL("image/webp").startsWith("data:image/webp"); } catch { return false; }
}

export async function captureVillage(view: HTMLElement, world: HTMLElement): Promise<Blob> {
  const { domToBlob } = await import("modern-screenshot");
  const w = view.clientWidth, h = view.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, PHOTO_EDGE / Math.max(w, h, 1));
  const box = view.getBoundingClientRect();
  const keep = (n: Node) => !(n instanceof Element) || n === view || n === world
    || (world.contains(n) && n.tagName !== "IFRAME" && !offscreenLeaf(n, box));
  let stop = 0;
  const limit = new Promise<never>((_, no) => { stop = window.setTimeout(() => no(new Error("사진을 찍는 데 너무 오래 걸려요. 잠시 뒤 다시 해 주세요.")), SHOOT_LIMIT_MS); });
  try {
    const blob = await Promise.race([
      domToBlob(view, { width: w, height: h, scale, type: webpOk() ? "image/webp" : "image/jpeg", quality: 0.85, filter: keep, font: false, timeout: 10000, drawImageInterval: 20, fetch: { requestInit: { mode: "cors", cache: "force-cache" } } }),
      limit,
    ]);
    if (!blob || !blob.size) throw new Error("사진을 찍지 못했어요.");
    return blob;
  } finally { window.clearTimeout(stop); }
}
