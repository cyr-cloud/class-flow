// 실습 가이드 그림을 누르면 화면 가득 크게 보여 준다 (CLS-131, 2026-12-30 사용자 「이미지 눌렀을때 최대화가 안돼」)
// 가이드 장은 iframe이 문서 길이만큼 길어서 교안 안에 띄우면 화면 밖에 뜬다 — 바깥 페이지에 띄운다

/** 누른 것이 가이드 안의 그림이면 그 그림을, 아니면 null */
export function guideImage(target: EventTarget | null): HTMLImageElement | null {
  const el = target as Element | null;
  if (typeof el?.closest !== "function") return null;
  const img = el.closest(".gdoc img") as HTMLImageElement | null;
  return img && !img.closest("a, button, label") ? img : null;
}

export function openImageZoom(src: string, alt: string) {
  if (document.querySelector("[data-guide-zoom]")) return;
  const box = document.createElement("div");
  box.dataset.guideZoom = "";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-modal", "true");
  box.setAttribute("aria-label", alt || "그림 크게 보기");
  box.style.cssText = "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(20,18,17,.88);cursor:zoom-out";
  const img = document.createElement("img");
  img.src = src;
  img.alt = alt;
  // 작은 캡처도 화면에 맞춰 키운다
  img.style.cssText = "width:100%;height:100%;object-fit:contain";
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "닫기 ✕";
  close.style.cssText = "position:absolute;top:16px;right:16px;padding:10px 18px;border:0;border-radius:999px;background:#fff;color:#222;font-weight:700;font-size:15px;cursor:pointer";
  box.append(img, close);
  const before = document.activeElement as HTMLElement | null;
  const done = () => { window.removeEventListener("keydown", onKey, true); box.remove(); before?.focus?.({ preventScroll: true }); };
  // 떠 있는 동안에는 방향키로 장이 넘어가지 않게 막는다
  const onKey = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === "Tab") e.preventDefault();
    if (e.key === "Escape") { e.preventDefault(); done(); }
  };
  box.addEventListener("click", done);
  window.addEventListener("keydown", onKey, true);
  // 전체화면이면 그 안에 넣어야 보인다
  (document.fullscreenElement ?? document.body).append(box);
  close.focus({ preventScroll: true });
}
