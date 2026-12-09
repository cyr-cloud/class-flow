// 마을 사진 찍기 (GAME-93, 2026-12-05 사용자 결정 「화면 그대로 다」). 지금 보이는 마을 화면(사람·이름표·말풍선 포함)을 그림 한 장으로.
// 단추·채팅 같은 화면 위 도구는 빼고 마을 바닥(world) 안만 찍는다. 전광판 유튜브 화면은 다른 사이트라 찍히지 않는다.
// 그림은 Supabase 서명 주소(다른 출처)라 라이브러리가 fetch로 다시 받아 넣는다.
//
// 모바일(아이폰) 고침(2026-12-06 사용자 「카메라 눌렀더니 모래시계가 되고 사진이 안 찍히지」):
// 아이폰 브라우저는 모두 사파리 엔진이라, 라이브러리가 그림 하나마다 「다시 그리기 대기」를 쌓는다(그림 수 × 100ms + 그림 수²/2 ms).
// 마을 전체 그림을 다 넣으면 1분 넘게 모래시계만 돈다. 그래서
// 1) 화면 밖에 있는 맨 끝 요소(그림·장식)는 빼고 2) 대기 간격을 줄이고 3) 20초가 넘으면 그만두고 안내한다.
// 4) 찍는 동안 view에 data-shooting을 달아 겹겹 그림자 필터·별 꼬리·움직임을 끈다(SpaceRoom.module.css, 2026-12-07 「또 느려진거같움」).

/** 긴 변 1600px 안으로 */
export const PHOTO_EDGE = 1600;
/** 이 시간이 넘으면 찍기를 그만두고 다시 해 달라고 안내한다 */
export const SHOOT_LIMIT_MS = 20000;

/** 묶음(자식이 있는 요소)은 자식이 조금 튀어나올 수 있어(이름표·말풍선·큰 건물) 이만큼 넓혀서 본다 */
export const GROUP_MARGIN = 400;

/** 화면(view) 밖이라 찍지 않아도 되는 요소인지.
 *  맨 끝 요소는 화면과 겹치지 않으면 뺀다. 묶음도 GROUP_MARGIN만큼 넓혀도 화면과 안 겹치면 통째로 뺀다
 *  (2026-12-07 사용자 「사진 찍기 버튼 누르면 모래시계 모양에서 거의 1분 기다려야 찍힘」: 화면 밖 건물·사람 묶음까지 복사하느라 느렸다) */
export function offscreenLeaf(el: { childElementCount: number; getBoundingClientRect(): { left: number; top: number; right: number; bottom: number; width: number; height: number } }, box: { left: number; top: number; right: number; bottom: number }): boolean {
  const group = el.childElementCount > 0, r = el.getBoundingClientRect();
  if (!group && !r.width && !r.height) return false;
  const m = group ? GROUP_MARGIN : 0;
  return r.right + m < box.left || r.left - m > box.right || r.bottom + m < box.top || r.top - m > box.bottom;
}

/** 아직 안 받아진 그림인지. 숨은 그림(display: none)은 loading="lazy"라 끝내 안 받아지는데,
 *  라이브러리가 그 그림을 10초(timeout)까지 기다렸다(GAME-125 · 2026-12-08 사용자 「사진 또 왜케 늦게 찍혀」 — 펫 걷기·앉기 그림 15장).
 *  안 받아진 그림은 어차피 화면에 안 보이니 뺀다 */
export function unloadedImage(el: { tagName: string; complete?: boolean; naturalWidth?: number }): boolean {
  return el.tagName === "IMG" && (!el.complete || !el.naturalWidth);
}

/** 찍기 전에 안 받아진 그림의 src를 잠깐 떼어 둔다. 되돌리는 함수를 돌려준다.
 *  라이브러리는 복사(filter)하기 전에 화면 안 「모든」 img가 받아질 때까지 기다린다(waitUntilLoad, filter와 상관없이).
 *  숨은 lazy 그림은 끝내 안 받아져 매번 10초를 꽉 채웠다 — GAME-125에서 filter로만 빼서 다시 느려졌다
 *  (2026-12-09 사용자 「사진 찍는거 다시 느려짐」「왜 자꾸 고쳐도 다시 느려지냐」, 운영에서 잰 값 11.2초).
 *  src가 없으면 라이브러리가 바로 넘어간다. 찍고 나면 같은 src를 다시 달아 lazy 그대로 둔다 */
export function parkUnloaded(root: { querySelectorAll(s: string): ArrayLike<Element> }): () => void {
  const parked: [Element, string][] = [];
  for (const el of Array.from(root.querySelectorAll("img"))) {
    const src = el.getAttribute("src");
    if (src && unloadedImage(el as unknown as { tagName: string; complete?: boolean; naturalWidth?: number })) { parked.push([el, src]); el.removeAttribute("src"); }
  }
  return () => { for (const [el, src] of parked) if (!el.hasAttribute("src")) el.setAttribute("src", src); };
}

/** 이 브라우저가 webp로 저장할 수 있는지(아이폰 사파리는 못 해서 jpeg로) */
function webpOk(): boolean {
  try { const c = document.createElement("canvas"); c.width = c.height = 1; return c.toDataURL("image/webp").startsWith("data:image/webp"); } catch { return false; }
}

/** trailClass: 별 꼬리 묶음의 클래스 이름(CSS 모듈이라 부르는 쪽이 넘긴다). 찍을 때 통째로 뺀다 */
export async function captureVillage(view: HTMLElement, world: HTMLElement, trailClass = ""): Promise<Blob> {
  const { domToBlob } = await import("modern-screenshot");
  const w = view.clientWidth, h = view.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, PHOTO_EDGE / Math.max(w, h, 1));
  const box = view.getBoundingClientRect();
  const keep = (n: Node) => !(n instanceof Element) || n === view || n === world
    || (world.contains(n) && n.tagName !== "IFRAME" && !unloadedImage(n as HTMLImageElement) && !offscreenLeaf(n, box));
  // 꼬리·빛 효과 끄기. 꺼진 모습이 계산된 뒤 찍도록 한 프레임 기다린다
  view.dataset.shooting = "1";
  const unpark = parkUnloaded(view);
  await new Promise((ok) => requestAnimationFrame(() => ok(null)));
  const keepNode = (n: Node) => keep(n) && !(n instanceof Element && !!trailClass && n.classList.contains(trailClass));
  let stop = 0;
  const limit = new Promise<never>((_, no) => { stop = window.setTimeout(() => no(new Error("사진을 찍는 데 너무 오래 걸려요. 잠시 뒤 다시 해 주세요.")), SHOOT_LIMIT_MS); });
  try {
    const blob = await Promise.race([
      domToBlob(view, { width: w, height: h, scale, type: webpOk() ? "image/webp" : "image/jpeg", quality: 0.85, filter: keepNode, font: false, timeout: 10000, drawImageInterval: 20, fetch: { requestInit: { mode: "cors", cache: "force-cache" } } }),
      limit,
    ]);
    if (!blob || !blob.size) throw new Error("사진을 찍지 못했어요.");
    return blob;
  } finally { window.clearTimeout(stop); unpark(); delete view.dataset.shooting; }
}
