"use client";

// 움직이는 교안 한 장을 슬라이드 자리에 띄운다 (CLS-44).
// 교안은 /lectures/<이름>/index.html 을 iframe으로 열고, 몇 번째 장·단계인지는 postMessage로 맞춘다.
// 화면 비율은 늘 16:9로 잡아 강사·학생 화면에서 판서 좌표가 같은 자리에 오게 한다.

import { useCallback, useEffect, useRef, useState } from "react";
import { lecturePassUrl } from "@/lib/lecture/passUrl";
import { cleanGuideToc, guideToc } from "@/lib/lecture/guideToc";
import type { WebDeck } from "@/lib/lecture/webDeck";
import { clickedJustNow } from "@/lib/lecture/deckClick";
import { guideImage, openImageZoom } from "@/lib/lecture/guideZoom";
import { decorateDeck } from "@/lib/lecture/deckDecor";
import { TEACHER_DECK_IFRAME_SANDBOX } from "@/lib/lecture/teacherDeck";

/** 지금 화면에 떠 있는 교안 창 수(전체화면을 열면 둘) */
let frames = 0;

export default function WebDeckFrame({
  sessionId,
  deck,
  page,
  step,
  fit,
  interactive,
  onSize,
  onKey,
  quiz,
  onPick,
}: {
  /** 실시간 수업 코드 — 교안 통과증(CLS-59)을 받을 때 쓴다 */
  sessionId: string;
  deck: WebDeck;
  page: number;
  step: number;
  fit: "width" | "contain";
  /** CLS-60 · 2026-12-07 사용자 「혼자 넘겨볼수있게」: 강사 또는 혼자 보는 학생의 넘김 입력 */
  interactive: boolean;
  onSize: (w: number, h: number) => void;
  onKey?: (dir: number) => void;
  /** 웹교안 퀴즈 장(CLS-45): 내 선택 · 집계(가릴 때 null) · 정답 공개 여부 · 고를 수 있는지 */
  quiz?: { picked: number[]; counts: number[] | null; total: number; reveal: boolean; canPick: boolean } | null;
  /** 학생이 교안 안의 선택지를 눌렀을 때 */
  onPick?: (choice: number) => void;
}) {
  // 강사가 올린 교안(t-…)은 격리 문서(출처 "null")라 메시지를 받는 쪽 주소를 «*»로, 받은 메시지는 출처 "null"도 받는다.
  // 그 대신 어느 창에서 왔는지(event.source)를 꼭 확인한다 (lib/lecture/teacherDeck.ts)
  const isolated = /^\/lectures\/t-[a-z0-9]{12}\//.test(deck.url);
  const target = isolated ? "*" : (typeof window === "undefined" ? "" : window.location.origin);
  const wrapRef = useRef<HTMLDivElement>(null);
  const docMode = useRef(false);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // 처음 연 장으로 시작하고, 그다음부터는 메시지로만 넘긴다(주소를 바꾸면 새로 불러와 애니메이션이 끊긴다)
  const [src] = useState(() => `${lecturePassUrl(`${deck.url}index.html?live=1`, { code: sessionId })}#${page}`);
  // 링크가 있는 장(실습 가이드, CLS-46)이면 학생도 그 장에서만 교안을 누를 수 있다 — 링크 말고는 눌러도 장이 넘어가지 않는다
  const [linkPage, setLinkPage] = useState<number | null>(null);
  // 가이드 장(CLS-55)은 긴 문서 — 교안이 알려 준 높이(폭 대비 비율)만큼 칸을 아래로 늘려 페이지 전체를 내려 읽는다
  const [doc, setDoc] = useState<{ slide: number; ratio: number } | null>(null);
  // CLS-84 · 2026-12-16 사용자 「전체화면 모드에서는 가이드가 스크롤이 안 됨」: 전체화면(contain)은 16:9 칸에 가둬 가이드 장의
  // 나머지가 잘렸다. 이제 전체화면에서도 가이드 장은 폭에 맞춰 길게 그리고, 그 칸 안에서 내려 읽는다
  const docRatio = doc && doc.slide === page ? doc.ratio : 0;
  const innerScroll = fit === "contain" && docRatio > 0;
  useEffect(() => { docMode.current = innerScroll; }, [innerScroll]);
  // CLS-83 · 2026-12-16 학생 QA 「넘기는 건 이전/다음 버튼으로만」, 사용자 「강사 화면에서도 마찬가지로」:
  // 교안은 화면을 눌러도 다음으로 넘기라고(cf-key) 알린다 — 퀴즈·링크·펼치기 같은 상호작용과 헷갈린다.
  // 교안 원본은 그대로 두고, 같은 사이트 iframe이라 교안 창의 클릭을 먼저 엿들어 «방금 누른 직후»의 넘김 요청만 버린다.
  // 키보드(→ ← PageDown PageUp 스페이스, 발표용 리모컨)로 온 넘김은 그대로 받는다
  const lastClick = useRef(-Infinity);
  const studentRef = useRef(!!onPick);
  useEffect(() => { studentRef.current = !!onPick; }, [onPick]);
  const watchClicks = useCallback(() => {
    try {
      const win = frameRef.current?.contentWindow as (Window & { __cfClickWatch?: boolean }) | null | undefined;
      if (!win || win.__cfClickWatch) return;
      win.addEventListener("click", (e) => {
        lastClick.current = performance.now();
        const img = guideImage(e.target);
        if (img) { e.preventDefault(); e.stopPropagation(); openImageZoom(img.currentSrc || img.src, img.alt); }
      }, true);
      const css = win.document.createElement("style");
      css.textContent = ".gdoc img{cursor:zoom-in}";
      win.document.head?.append(css);
      win.__cfClickWatch = true;
    } catch { /* 다른 사이트 교안이면 엿들을 수 없다 — 그때는 예전처럼 */ }
    // CLS-87·88: 눌리는 요소 표시 · 가이드 단계 들여쓰기(학생 = 보기를 눌러 답하는 쪽)
    try {
      const d = frameRef.current?.contentDocument;
      if (d?.body) decorateDeck(d, studentRef.current);
    } catch { /* 다른 사이트 교안이면 건너뛴다 */ }
    // 격리 교안(t-…)은 위처럼 손댈 수 없다 — 올릴 때 넣은 장식에 학생 화면인지만 알린다
    if (isolated) frameRef.current?.contentWindow?.postMessage({ type: "cf-decor", student: studentRef.current }, "*");
  }, [isolated]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const w = fit === "contain" && ch > 0 && !docMode.current ? Math.min(cw, (ch * 16) / 9) : cw;
      setBox((prev) => (Math.abs(prev.w - w) < 0.5 ? prev : { w, h: (w * 9) / 16 }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit, innerScroll]);

  useEffect(() => { if (box.w > 0) onSize(box.w, box.h); }, [box, onSize]);

  const send = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "cf-goto", slide: page, step }, target);
  }, [page, step, target]);

  useEffect(send, [send]);

  // 퀴즈 상태는 내용이 바뀔 때만 다시 보낸다(매 렌더마다 새 객체라 글자로 비교)
  const quizText = JSON.stringify(quiz ?? null);
  const sendQuiz = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "cf-quiz", slide: page, quiz: JSON.parse(quizText) }, target);
  }, [page, quizText, target]);
  useEffect(sendQuiz, [sendQuiz]);

  // 학생 화면 오른쪽 열에 목차 카드가 있으면 교안 안 목차 카드는 숨긴다(CLS-74). 바뀔 때만 보낸다
  const hostSent = useRef<boolean | null>(null);
  const tellTocHost = useCallback(() => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    const host = guideToc.hosted;
    if (hostSent.current === host) return;
    hostSent.current = host;
    win.postMessage({ type: "cf-toc-host", host }, target);
  }, [target]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frameRef.current?.contentWindow || (event.origin !== window.location.origin && !(isolated && event.origin === "null"))) return;
      const data = event.data as { type?: string; dir?: number } | null;
      if (data?.type === "cf-ready") { watchClicks(); send(); sendQuiz(); tellTocHost(); }
      // 가이드 장 목차(CLS-74)는 교안이 보내고 학생 화면 오른쪽 열 카드(GuideTocCard)가 그린다
      const tocMsg = data as { type?: string; slide?: number } | null;
      if (tocMsg?.type === "cf-toc" && tocMsg.slide === page) guideToc.set(cleanGuideToc(tocMsg));
      const pick = data as { type?: string; slide?: number; choice?: number } | null;
      if (pick?.type === "cf-pick" && onPick && pick.slide === page && Number.isInteger(pick.choice)) onPick(pick.choice as number);
      if (data?.type === "cf-key" && interactive && (data.dir === 1 || data.dir === -1) && !clickedJustNow(lastClick.current)) onKey?.(data.dir);
      // 교안의 「결과물 올리기」 버튼 — 학생 화면의 결과물 창을 연다(CLS-121)
      if (data?.type === "cf-lab") window.dispatchEvent(new CustomEvent("cf-open-lab"));
      // 가이드 끝의 이전 · 다음 가이드 버튼(CLS-130) — 학생 화면이 혼자 넘겨 보기로 그 장을 연다
      const go = data as { type?: string; slide?: number } | null;
      if (go?.type === "cf-go" && Number.isInteger(go.slide)) window.dispatchEvent(new CustomEvent("cf-open-slide", { detail: go.slide }));
      const links = data as { type?: string; slide?: number; has?: boolean } | null;
      if (links?.type === "cf-links" && Number.isInteger(links.slide)) setLinkPage(links.has ? links.slide as number : null);
      const docMsg = data as { type?: string; slide?: number; ratio?: number; y?: number } | null;
      if (docMsg?.type === "cf-doc" && Number.isInteger(docMsg.slide)) {
        const slide = docMsg.slide as number;
        const ratio = Math.max(0, Math.min(40, Number(docMsg.ratio) || 0));
        // 칸이 조금 줄면 교안 안에 세로 스크롤바가 생겨 폭이 좁아지고, 글이 다시 접혀 높이가 늘어나는 걸 되풀이한다(화면 흔들림).
        // 같은 장에서 5% 안쪽으로 줄어드는 높이는 무시해 그 되풀이를 끊는다
        setDoc((prev) => (prev && prev.slide === slide && ratio > 0 && ratio < prev.ratio && prev.ratio - ratio < prev.ratio * 0.05 ? prev : { slide, ratio }));
        if (ratio > 0) tellTocHost();
      }
      // 왼쪽 목차를 누르면 그 자리까지 페이지를 내린다
      if (docMsg?.type === "cf-scroll" && docMsg.slide === page && frameRef.current && innerScroll) {
        wrapRef.current?.scrollTo({ top: Math.max(0, (Number(docMsg.y) || 0) - 12), behavior: "smooth" });
      } else if (docMsg?.type === "cf-scroll" && docMsg.slide === page && frameRef.current) {
        const top = frameRef.current.getBoundingClientRect().top + window.scrollY + (Number(docMsg.y) || 0) - headerBottom() - 12;
        window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [interactive, onKey, send, sendQuiz, onPick, page, tellTocHost, watchClicks, innerScroll, isolated]);

  // 목차 카드 쪽 — 장이 바뀌면 지난 장 목차를 지우고, 카드에서 누른 자리는 교안에 보낸다
  useEffect(() => {
    const off = guideToc.onGo((go) => frameRef.current?.contentWindow?.postMessage({ type: "cf-toc-go", slide: page, go }, target));
    return () => { off(); if (frames <= 1) guideToc.set(null); };
  }, [page, target]);
  // 전체화면을 닫을 때 뒤에 있던 교안의 목차까지 지우지 않는다(CLS-129). 위 정리보다 늦게 세도록 아래에 둔다
  useEffect(() => { frames += 1; return () => { frames -= 1; }; }, []);
  // 카드가 생기거나 없어지면 교안 안 목차를 숨기거나 되살린다
  useEffect(() => guideToc.subscribe(tellTocHost), [tellTocHost]);

  // 장을 넘기면 맨 위부터 — 긴 가이드 장을 내려 읽다 넘기면 다음 장이 중간부터 보였다(CLS-83)
  const firstPage = useRef(true);
  useEffect(() => {
    if (firstPage.current) { firstPage.current = false; return; }
    wrapRef.current?.scrollTo({ top: 0 });
    const frame = frameRef.current;
    if (!frame || fit !== "width") return;
    const top = frame.getBoundingClientRect().top + window.scrollY - headerBottom() - 12;
    if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top) });
  }, [page, fit]);

  // 전체화면 가이드 장: 칸 안 스크롤 위치를 교안에 알리고(목차 따라오기), 위아래 방향키로 내려 읽는다
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!innerScroll || !wrap) return;
    const tell = () => frameRef.current?.contentWindow?.postMessage({ type: "cf-view", top: wrap.scrollTop, h: wrap.clientHeight }, target);
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement | null)?.closest?.("input,textarea,select,[contenteditable=true]")) return;
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      wrap.scrollBy({ top: e.key === "ArrowDown" ? 120 : -120 });
    };
    tell();
    wrap.addEventListener("scroll", tell, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { wrap.removeEventListener("scroll", tell); window.removeEventListener("keydown", onKey); };
  }, [innerScroll, target]);

  // 늘어난 칸에서는 페이지 스크롤 위치를 교안에 알려 목차가 보이는 곳을 따라오게 한다
  useEffect(() => {
    if (!docRatio || innerScroll) return;
    const tell = () => {
      const frame = frameRef.current;
      if (!frame) return;
      const rect = frame.getBoundingClientRect();
      const top = Math.max(0, headerBottom() - rect.top);
      // h: 칸 중 지금 화면에 보이는 높이 — 교안 목차 카드가 그보다 길면 카드 안에서 스크롤한다(CLS-73)
      const h = Math.max(0, Math.min(window.innerHeight, rect.bottom) - Math.max(headerBottom(), rect.top));
      frame.contentWindow?.postMessage({ type: "cf-view", top, h }, target);
    };
    tell();
    window.addEventListener("scroll", tell, { passive: true });
    window.addEventListener("resize", tell);
    return () => { window.removeEventListener("scroll", tell); window.removeEventListener("resize", tell); };
  }, [docRatio, innerScroll, target]);

  return (
    <div ref={wrapRef} data-doc={docRatio ? "" : undefined} className={innerScroll ? "h-full w-full overflow-y-auto overflow-x-hidden overscroll-contain [scrollbar-gutter:stable]" : fit === "contain" ? "flex h-full w-full items-center justify-center" : "flex w-full justify-center"}>
      <div
        className="overflow-hidden rounded-lg bg-[#0b0d12]"
        style={box.w > 0 ? { width: box.w, height: docRatio ? Math.ceil(box.w * docRatio) : box.h } : { width: "100%", aspectRatio: "16 / 9" }}
      >
        <iframe
          ref={frameRef}
          src={src}
          title={`${deck.title}, ${page}장`}
          onLoad={() => { hostSent.current = null; watchClicks(); send(); sendQuiz(); tellTocHost(); }}
          // 학생은 보기만 — 단, 퀴즈 장에서는 선택지를 누를 수 있게 연다
          className={`block h-full w-full border-0 ${interactive || quiz?.canPick || linkPage === page ? "" : "pointer-events-none"}`}
          // 같은 사이트의 교안만 띄운다(주소 검사: lib/lecture/webDeck.ts). 영상·전체화면용으로 허용만 최소로
          allow="autoplay; fullscreen"
          sandbox={isolated ? TEACHER_DECK_IFRAME_SANDBOX : undefined}
          // 긴 가이드 장은 바깥 페이지가 내려 읽는다 — 교안 안 스크롤바는 폭을 바꿔 흔들림을 만들므로 끈다
          scrolling="no"
        />
      </div>
    </div>
  );
}

/** 화면 위에 붙어 있는 머리글이 끝나는 높이 — 목차로 이동할 때 그 아래로 맞춘다 */
function headerBottom() {
  let bottom = 0;
  document.querySelectorAll("header").forEach((el) => {
    const style = window.getComputedStyle(el);
    if (style.position === "sticky" || style.position === "fixed") bottom = Math.max(bottom, el.getBoundingClientRect().bottom);
  });
  return Math.max(0, bottom);
}
