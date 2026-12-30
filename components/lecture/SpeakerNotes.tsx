"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { SlideNote } from "@/lib/lecture/pptxNotes";
import { expectFullscreenDrop } from "@/lib/lecture/keepFullscreen";

// 2026-12-19 사용자 「핸드폰으로 대본 볼 때 가독성이 너무 안 좋다, 멀리서도 보이게 기본값을 크게」:
// 2026-12-19 2차 「전체가 다 커졌다, 대본 안의 글씨만 크게」: 화면 폭 설정(viewport)은 빼서 버튼 줄은 예전 크기로 두고,
// 대본 글씨만 키운다. 휴대폰은 창을 PC 너비(약 980)로 그려 0.4배쯤 줄여 보여 주므로 80px ≈ 눈에 32px
const SIZE_KEY = "classflow:notes-size-v3";
const SIZES = [16, 18, 21, 24, 28, 33, 40, 48, 56, 64, 80, 96, 112];
const PHONE_SIZE = 10;
const DESK_SIZE = 2;

// 강의 대본. 화면을 공유해도 보이지 않게 별도 창으로 떼어낼 수 있다.
// 움직이는 교안이 붙어 있으면 교안 장마다 넣어 둔 대본(<template class="notes">, PPT 대본에서 뽑은 것)을 쓴다.
// 교안에 장을 끼우면(실습 가이드 등) PPT 쪽 번호와 교안 장 위치가 어긋나기 때문이다 (2026-12-07)
export default function SpeakerNotes({ sessionId, page, slideNo, total, added, source, onStep, webDeckUrl, presentSlot }: {
  sessionId: string; page: number; slideNo: number; total: number; added: boolean; source: "sample" | "cloud" | "local" | "pdf"; onStep: (delta: number) => void;
  webDeckUrl?: string | null;
  /** 전체화면 조작 바의 빈자리. 있으면 거기에 「대본 띄우기」 버튼을 넣는다 (CLS-123) */
  presentSlot?: HTMLElement | null;
}) {
  const [open, setOpen] = useState(false);
  const [notes, setNotes] = useState<SlideNote[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [popup, setPopup] = useState<Window | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [size, setSize] = useState(2);
  const step = useRef(onStep);
  useEffect(() => { step.current = onStep; });

  useEffect(() => {
    if ((!open && !popup) || notes || (source === "pdf" && !webDeckUrl)) return;
    let active = true;
    async function load() {
      try {
        let result: SlideNote[];
        if (webDeckUrl) {
          const { parseWebDeckNotes } = await import("@/lib/lecture/webDeck");
          const { lecturePassUrl } = await import("@/lib/lecture/passUrl");
          // CLS-61 · 2026-12-07 사용자 「같은 처리가 필요한 다른 경로」: 대본 조회도 기존 강사 토큰을 전달한다.
          const { liveClient } = await import("@/lib/live/client");
          const response = await fetch(lecturePassUrl(`${webDeckUrl}index.html`, { code: sessionId }), { cache: "no-store", headers: liveClient(sessionId).teacherHeaders() });
          if (!response.ok) throw new Error("교안의 강의 대본을 불러오지 못했어요.");
          result = parseWebDeckNotes(await response.text()).map((text, i) => ({ slideNo: i + 1, text }));
        } else if (source === "cloud") {
          const { originalSharedPpt } = await import("@/lib/conversion/client");
          const { extractNotes } = await import("@/lib/lecture/pptxNotes");
          result = extractNotes(await originalSharedPpt(sessionId));
        } else {
          const url = source === "sample" ? "/api/speaker-notes" : "/api/local-material";
          const response = await fetch(`${url}?sessionId=${encodeURIComponent(sessionId)}`, {
            headers: { "x-teacher-token": localStorage.getItem(`classflow:teacher:${sessionId}`) ?? "" }, cache: "no-store",
          });
          const body = await response.json();
          if (!response.ok) throw new Error(body.error ?? "대본을 불러오지 못했어요.");
          result = body.notes;
        }
        if (active) setNotes(result);
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "대본을 불러오지 못했어요."); }
    }
    void load();
    return () => { active = false; };
  }, [open, popup, notes, source, sessionId, attempt, webDeckUrl]);

  // 강사 화면을 닫거나 자료를 바꾸면 대본 창도 닫는다
  useEffect(() => {
    if (!popup) return;
    const gone = () => setPopup(null);
    const close = () => popup.close();
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); step.current(1); }
      if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); step.current(-1); }
    };
    popup.addEventListener("pagehide", gone);
    popup.addEventListener("keydown", key);
    window.addEventListener("pagehide", close);
    // 닫힘 신호를 놓쳐도 강사 화면이 "떼어낸 상태"에 갇히지 않게 한다
    const watch = setInterval(() => { if (popup.closed) gone(); }, 1000);
    return () => {
      clearInterval(watch);
      popup.removeEventListener("pagehide", gone);
      popup.removeEventListener("keydown", key);
      window.removeEventListener("pagehide", close);
      popup.close();
    };
  }, [popup]);

  const show = useCallback((win: Window | null) => {
    if (!win) { setBlocked(true); return; }
    setBlocked(false);
    const phone = Math.min(win.screen?.width || 9999, window.innerWidth) < 700;
    setSize(phone ? PHONE_SIZE : DESK_SIZE);
    try { const saved = localStorage.getItem(SIZE_KEY); if (saved !== null && SIZES[Number(saved)]) setSize(Number(saved)); } catch { /* 기본 크기로 둔다 */ }
    win.document.title = "강의 대본 — 공유하지 않는 창";
    win.document.documentElement.lang = "ko";
    Object.assign(win.document.body.style, { margin: "0", background: "#262626", color: "#f6f1ea", fontFamily: getComputedStyle(document.body).fontFamily });
    setPopup(win);
    setOpen(false);
  }, []);
  const detach = () => show(window.open("", "", "popup=yes,width=560,height=720"));
  // CLS-123: 전체화면에서 window.open을 쓰면 크롬이 전체화면을 푼다. 항상 위에 뜨는 작은 창(Document PiP)은 풀지 않고, 전체화면 뒤로 숨지도 않는다
  const floatOverPresentation = async () => {
    const pip = (window as { documentPictureInPicture?: { requestWindow(o: { width: number; height: number }): Promise<Window> } }).documentPictureInPicture;
    expectFullscreenDrop();
    if (!pip) { detach(); return; }
    try { show(await pip.requestWindow({ width: 520, height: 560 })); } catch { expectFullscreenDrop(); detach(); }
  };
  const resize = (delta: number) => setSize((s) => {
    const next = Math.max(0, Math.min(SIZES.length - 1, s + delta));
    try { localStorage.setItem(SIZE_KEY, String(next)); } catch { /* 이번만 쓴다 */ }
    return next;
  });

  const text = notes?.find(note => note.slideNo === page)?.text.trim();
  const retry = () => { setError(""); setAttempt(a => a + 1); };
  const state = added ? "추가한 참여형과 이미지 페이지에는 발표자 노트가 없어요."
    : source === "pdf" && !webDeckUrl ? "PDF에는 발표자 노트가 없어요. 대본이 포함된 PPTX를 올려 주세요."
    : error ? error
    : !notes ? "PPT에서 강의 대본을 불러오는 중이에요…"
    : text ? "" : "이 슬라이드에는 발표자 노트가 없어요.";

  return <section className="mt-4 rounded-2xl border border-line bg-paper">
    <div className="flex items-center gap-2 pr-4">
      <button type="button" aria-expanded={open} aria-controls="speaker-notes" onClick={() => setOpen(!open)} disabled={!!popup} className="flex min-w-0 flex-1 items-center justify-between gap-3 px-5 py-4 text-left font-semibold text-ink disabled:cursor-default">
        <span>강의 대본 <span className="ml-2 text-xs font-normal text-mute">{popup ? "별도 창에서 보는 중" : "강사 화면 전용"}</span></span>{!popup && <span>{open ? "접기 ▴" : "펼치기 ▾"}</span>}
      </button>
      {popup
        ? <button type="button" onClick={() => { popup.close(); setPopup(null); }} className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">창 닫기</button>
        : <button type="button" onClick={detach} className="shrink-0 rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">별도 창으로 떼기 ↗</button>}
    </div>
    {blocked && <p role="alert" className="px-5 pb-4 text-sm text-mocha-deep">브라우저가 새 창을 막았어요. 주소창의 팝업 차단을 이 사이트에서 허용한 뒤 다시 눌러 주세요.</p>}
    {popup && <p className="border-t border-line px-5 py-4 text-sm text-ink-soft">화면을 공유할 때는 <b className="text-ink">전체 화면이 아니라 이 탭이나 이 창만</b> 골라 주세요. 전체 화면을 공유하면 대본 창도 보여요.</p>}
    {open && !popup && <div id="speaker-notes" className="border-t border-line px-5 py-5">
      <p className="mb-3 text-xs text-mute">슬라이드를 넘기면 대본도 바뀝니다. 화면을 공유할 때는 별도 창으로 떼어 두세요.</p>
      {state
        ? <p role={error ? "alert" : "status"} className="text-ink-soft">{state}{error && !added && <button className="ml-2 underline" onClick={retry}>다시 불러오기</button>}</p>
        : <p className="whitespace-pre-wrap break-words text-lg leading-loose text-ink">{text}</p>}
    </div>}
    {presentSlot && createPortal(
      <button type="button" title="탭이나 창만 공유하면 대본은 보이지 않아요. 전체 화면을 공유하면 보여요."
        onClick={(e) => { e.currentTarget.blur(); if (popup) { popup.close(); setPopup(null); } else void floatOverPresentation(); }}
        className="rounded-full border border-white/25 px-4 py-2 text-sm text-white transition-colors hover:border-white">
        {popup ? "대본 닫기" : blocked ? "대본 창이 막혔어요" : "대본 띄우기 ↗"}
      </button>, presentSlot)}
    {popup && createPortal(
      <div style={{ display: "flex", flexDirection: "column", height: "100vh" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "#3a322d", fontSize: 14 }}>
          <b style={{ marginRight: "auto" }}>{slideNo} / {total}</b>
          <PopButton label="이전 슬라이드" onClick={() => onStep(-1)}>◀ 이전</PopButton>
          <PopButton label="다음 슬라이드" onClick={() => onStep(1)}>다음 ▶</PopButton>
          <PopButton label="글자 작게" onClick={() => resize(-1)}>가−</PopButton>
          <PopButton label="글자 크게" onClick={() => resize(1)}>가＋</PopButton>
        </div>
        <div key={slideNo} style={{ flex: 1, overflowY: "auto", padding: "22px 20px 60px", fontSize: SIZES[size], lineHeight: 1.6, whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
          {state ? <span role={error ? "alert" : "status"} style={{ opacity: 0.75 }}>{state} {error && !added && <PopButton label="다시 불러오기" onClick={retry}>다시 불러오기</PopButton>}</span> : text}
        </div>
      </div>,
      popup.document.body,
    )}
  </section>;
}

// 새 창에는 사이트 스타일이 없어서 여기서 직접 꾸민다
function PopButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-label={label} onClick={onClick} style={{ cursor: "pointer", border: "1px solid #7a6a5e", borderRadius: 99, padding: "6px 13px", background: "transparent", color: "inherit", font: "inherit", fontSize: 14 }}>{children}</button>;
}
