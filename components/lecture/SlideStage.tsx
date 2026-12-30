"use client";

// 슬라이드 + 판서 레이어를 겹쳐 놓은 무대.
// 강사 화면·학생 화면·전체화면 발표에서 모두 이걸 쓴다. 판서 도구는 강사에게만 보인다.

import { useCallback, useEffect, useState } from "react";
import SlideViewer from "../SlideViewer";
import InkCanvas from "./InkCanvas";
import SlideReactions, { SlideReactionButtons } from "./SlideReactions";
import { InkTool, inkStore } from "@/lib/lecture/inkStore";
import { deckStore, tallyOf, useCurrentSlide, useDeckState, useResponderId } from "@/lib/lecture/useDeck";
import WordCloudSlide from "./WordCloudSlide";
import SurveySlide from "./SurveySlide";
import ReviewFormSlide from "./ReviewFormSlide";
import WebDeckFrame from "./WebDeckFrame";
import { progressPick, progressShown } from "@/lib/lecture/progressPick";
import { webPage, type WebDeck } from "@/lib/lecture/webDeck";

const TOOLS: { tool: InkTool; label: string; title: string }[] = [
  { tool: "pen", label: "✎", title: "펜" },
  { tool: "highlighter", label: "▬", title: "형광펜" },
  { tool: "line", label: "╱", title: "직선" },
  { tool: "arrow", label: "↗", title: "화살표" },
  { tool: "rect", label: "▭", title: "사각형" },
  { tool: "ellipse", label: "◯", title: "원" },
];

// 밝은 덱·어두운 덱 양쪽에서 보이는 색으로 고른다
const COLORS = ["#d94f4f", "#a47864", "#7391c8", "#8ba475", "#f5c542", "#ffffff"];

const WIDTHS: { label: string; value: number }[] = [
  { label: "가늘게", value: 0.002 },
  { label: "보통", value: 0.004 },
  { label: "굵게", value: 0.008 },
];

export default function SlideStage({
  sessionId,
  pdfKey,
  page,
  fit = "width",
  onLoaded,
  canDraw = false,
  keyboardActive = true,
  className,
  pen,
  onPenChange,
  webDeck,
  webStep = 0,
  onWebKey,
  reveal = false,
  readOnly = false,
  reviewing = false,
}: {
  sessionId: string;
  pdfKey: string | null;
  page: number;
  fit?: "width" | "contain";
  onLoaded?: (total: number) => void;
  /** 강사만 true. false면 남이 그린 것만 보인다 */
  canDraw?: boolean;
  /** 발표 화면 뒤에 남아 있는 무대는 단축키를 처리하지 않는다. */
  keyboardActive?: boolean;
  className?: string;
  /** 판서 켜짐을 밖에서 쥐면(강사 화면 도구 줄) 아래 도구 모음은 켜졌을 때만 보인다 */
  pen?: boolean;
  onPenChange?: (on: boolean) => void;
  /** 움직이는 교안(CLS-44). 이 장이 웹교안 범위 안이면 PDF 대신 교안을 띄운다 */
  webDeck?: WebDeck | null;
  webStep?: number;
  /** 강사가 교안 안을 눌렀거나 교안에 초점이 있을 때 누른 → / ← */
  onWebKey?: (dir: number) => void;
  /** 정답 공개 — 웹교안 퀴즈 장에서 정답 표시·집계 공개에 쓴다 */
  reveal?: boolean;
  /** CLS-60 · 2026-12-07 사용자 「복습할땐」: 다른 장의 실시간 응답은 보내지 않는다 */
  readOnly?: boolean;
  /** CLS-91: 복습 화면. readOnly여도 교안 퀴즈는 고를 수 있고, 고르면 내 화면에만 정답이 보인다. 이모지 반응은 닫는다 */
  reviewing?: boolean;
}) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [ownPen, setOwnPen] = useState(false);
  const controlled = pen !== undefined;
  const penOn = controlled ? pen : ownPen;
  const setPenOn = (next: (on: boolean) => boolean) => { const v = next(penOn); if (controlled) onPenChange?.(v); else setOwnPen(v); };
  const [tool, setTool] = useState<InkTool>("pen");
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(WIDTHS[1].value);
  const slide = useCurrentSlide(sessionId, page);
  const sourcePage = slide?.pdfPage ?? page;
  const content = slide?.content;
  const web = webPage(webDeck, sourcePage, Boolean(content));
  // 웹교안 퀴즈(CLS-45): 학생은 교안 슬라이드의 선택지를 바로 누른다. 문항은 장마다 하나(web-pNNN-q1)
  const { responses } = useDeckState(sessionId);
  const me = useResponderId();
  const webItem = web !== null ? slide?.items.find((i) => i.id.startsWith("web-")) ?? null : null;
  // 실습 가이드 장은 이모지 반응 대신 Step별 진행 체크를 쓴다 (CLS-58, 2026-12-07 사용자 「가이드 페이지에선 이거 빼주고 대신 step별로」)
  const guidePage = !!slide?.items.some((i) => i.progress);
  // 진행 체크는 누르는 순간 앞 Step까지 켠다(CLS-132) — 서버 답이 오면(내 답이 from에서 바뀌면) 그쪽을 따른다
  const [tapped, setTapped] = useState<{ item: string; from: string; choices: number[] } | null>(null);
  const saved = webItem?.progress ? tallyOf(webItem, responses, me).mineChoices : [];
  const progressMine = webItem && tapped?.item === webItem.id && tapped.from === saved.join() ? tapped.choices : saved;
  const savedKey = saved.join();
  const webQuiz = webItem ? (() => {
    const { counts, total, mineChoices } = tallyOf(webItem, responses, me);
    const hasAnswer = webItem.hasAnswer ?? webItem.answers.length > 0;
    const shown = reveal || (reviewing && mineChoices.length > 0);
    const open = canDraw || !hasAnswer || shown;
    return { picked: webItem.progress ? progressShown(progressMine) : mineChoices, counts: open ? counts : null, total, reveal: shown && hasAnswer, canPick: (!readOnly || reviewing) && !canDraw && !(shown && hasAnswer) };
  })() : null;
  const onPick = useCallback((choice: number) => {
    if ((readOnly && !reviewing) || !webItem || choice < 0 || choice >= webItem.options.length) return;
    // 실습 진행 체크는 다시 누르면 해제된다(CLS-129)
    const choices = webItem.progress ? progressPick(progressMine, choice) : undefined;
    if (choices) setTapped({ item: webItem.id, from: savedKey, choices });
    void Promise.resolve(deckStore.respond(sessionId, webItem.id, choice, choices)).catch(() => setTapped(null));
  }, [sessionId, webItem, readOnly, reviewing, progressMine, savedKey, setTapped]);

  const onSize = useCallback((w: number, h: number) => {
    setSize((prev) => (Math.abs(prev.w - w) < 0.5 && Math.abs(prev.h - h) < 0.5 ? prev : { w, h }));
  }, []);

  const drawing = canDraw && penOn && !content;

  useEffect(() => {
    if (!drawing || !keyboardActive) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey) return;
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
      const target = event.target;
      if (target instanceof HTMLElement && (
        target.isContentEditable || target.closest('input, textarea, select, [role="dialog"], [role="textbox"]')
      )) return;
      event.preventDefault();
      inkStore.undo(sessionId, sourcePage);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawing, keyboardActive, sessionId, sourcePage]);

  const chip = (active: boolean) =>
    `flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm transition-colors ${
      active ? "bg-ink text-white" : "text-ink-soft hover:bg-gardenia"
    }`;

  return (
    <div className={`relative flex min-h-0 flex-col ${className ?? ""}`}>
      <div className={`relative min-h-0 ${fit === "contain" ? "flex-1" : ""}`}>
      {/* 답할 수 없을 때(복습·다른 장)는 흐리게 — 눌러도 반응 없는 채로 두지 않는다(CLS-86) */}
      {content ? <div inert={readOnly} className={`${fit === "contain" ? "h-full w-full overflow-auto" : "w-full"} ${readOnly && content.type !== "image" ? "cursor-not-allowed opacity-60" : ""}`}>
        {content.type === "survey" ? <SurveySlide key={content.id} sessionId={sessionId} content={content} teacher={canDraw} /> : content.type === "form" ? <ReviewFormSlide key={content.id} sessionId={sessionId} content={content} teacher={canDraw} /> : content.type === "wordcloud" ? <WordCloudSlide key={content.id} sessionId={sessionId} slideId={content.id} prompt={content.prompt} teacher={canDraw} /> :
          <div className={`flex items-center justify-center rounded-xl bg-gardenia ${fit === "contain" ? "h-full" : "aspect-video"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={content.imageUrl} alt={slide?.title ?? "추가한 이미지"} className="max-h-full max-w-full object-contain" />
          </div>}
      </div> : web !== null && webDeck ? <WebDeckFrame
        key={webDeck.url}
        sessionId={sessionId}
        deck={webDeck}
        page={web}
        step={webStep}
        fit={fit}
        interactive={canDraw || !!onWebKey}
        onSize={onSize}
        onKey={onWebKey}
        quiz={webQuiz}
        onPick={canDraw ? undefined : onPick}
      /> : <SlideViewer
        pdfKey={pdfKey}
        page={sourcePage}
        fit={fit}
        onLoaded={onLoaded}
        onSize={onSize}
        className={fit === "contain" ? "h-full w-full" : "w-full"}
      />}

      {!content && <InkCanvas
        sessionId={sessionId}
        slideNo={sourcePage}
        width={size.w}
        height={size.h}
        drawing={drawing}
        tool={tool}
        color={color}
        lineWidth={width}
      />}

      {pdfKey && !content && size.w > 0 && !guidePage && !reviewing && <SlideReactions key={`${sessionId}:${page}`} sessionId={sessionId} page={page} />}
      </div>

      {pdfKey && !content && size.w > 0 && !canDraw && !guidePage && !reviewing && <SlideReactionButtons sessionId={sessionId} page={page} />}

      {canDraw && !content && size.w > 0 && (!controlled || penOn) && (
        // 도구 모음은 슬라이드 밖에 둬서 본문과 판서 좌표를 가리지 않는다
        <div role="group" aria-label="판서 도구" className="mx-auto mt-2 flex w-fit max-w-full shrink-0 flex-wrap items-center justify-center gap-1 rounded-2xl border border-line bg-paper px-2 py-1.5 shadow-sm">
          <button
            onClick={() => setPenOn((v) => !v)}
            title="판서 켜기/끄기"
            className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium transition-colors ${
              penOn ? "bg-mocha text-white" : "text-ink-soft hover:bg-gardenia"
            }`}
          >
            {controlled ? "판서 끄기" : penOn ? "판서 중" : "판서"}
          </button>

          {penOn && (
            <>
              <span className="mx-1 h-5 w-px shrink-0 bg-line" />
              {TOOLS.map((t) => (
                <button
                  key={t.tool}
                  onClick={() => setTool(t.tool)}
                  title={t.title}
                  className={chip(tool === t.tool)}
                >
                  {t.label}
                </button>
              ))}

              <span className="mx-1 h-5 w-px shrink-0 bg-line" />
              {COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  title="색"
                  className={`h-6 w-6 shrink-0 rounded-full border transition-transform ${
                    color === c ? "scale-110 border-ink" : "border-line-strong"
                  }`}
                  style={{ background: c }}
                />
              ))}

              <span className="mx-1 h-5 w-px shrink-0 bg-line" />
              <select
                value={width}
                onChange={(e) => setWidth(Number(e.target.value))}
                className="shrink-0 rounded-full bg-transparent px-1 py-1 text-xs text-ink-soft outline-none"
              >
                {WIDTHS.map((w) => (
                  <option key={w.value} value={w.value}>
                    {w.label}
                  </option>
                ))}
              </select>

              <span className="mx-1 h-5 w-px shrink-0 bg-line" />
              <button
                onClick={() => inkStore.undo(sessionId, sourcePage)}
                title="되돌리기 (Ctrl+Z / ⌘Z)"
                className={chip(false)}
              >
                ↶
              </button>
              <button
                onClick={() => inkStore.clearSlide(sessionId, sourcePage)}
                title="이 슬라이드 판서 지우기"
                className="shrink-0 rounded-full px-3 py-1 text-sm text-ink-soft transition-colors hover:bg-rosetan/15 hover:text-rosetan"
              >
                지우기
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

