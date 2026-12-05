// 마을 사진 찍기 (GAME-93, 2026-12-05 사용자 결정 「화면 그대로 다」). 지금 보이는 마을 화면(사람·이름표·말풍선 포함)을 그림 한 장으로.
// 단추·채팅 같은 화면 위 도구는 빼고 마을 바닥(world) 안만 찍는다. 전광판 유튜브 화면은 다른 사이트라 찍히지 않는다.
// 그림은 Supabase 서명 주소(다른 출처)라 라이브러리가 fetch로 다시 받아 넣는다.

/** 긴 변 1600px 안으로 */
export const PHOTO_EDGE = 1600;

export async function captureVillage(view: HTMLElement, world: HTMLElement): Promise<Blob> {
  const { domToBlob } = await import("modern-screenshot");
  const w = view.clientWidth, h = view.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, PHOTO_EDGE / Math.max(w, h, 1));
  const keep = (n: Node) => !(n instanceof Element) || n === view || n === world || (world.contains(n) && n.tagName !== "IFRAME");
  const blob = await domToBlob(view, { width: w, height: h, scale, type: "image/webp", quality: 0.85, filter: keep, font: false, timeout: 15000, fetch: { requestInit: { mode: "cors", cache: "force-cache" } } });
  if (!blob || !blob.size) throw new Error("사진을 찍지 못했어요.");
  return blob;
}
