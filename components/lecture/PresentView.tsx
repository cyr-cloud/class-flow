"use client";

// 전체화면 발표 모드. 강사·학생이 같이 쓴다.
//
// 슬라이드는 화면에 꽉 채우되, 참여요소가 걸린 슬라이드에서는 옆(좁은 화면에서는 아래)에
// 패널을 띄운다 — 강사는 응답 현황을 보면서 진행하고, 학생은 전체화면에서도 답을 눌러야 한다.
//
// 브라우저 전체화면(Fullscreen API)이 막힌 환경에서도 오버레이만으로 동작한다.

import WebStepDots, { webStepInfo } from "./WebStepDots";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { QRCodeSVG } from "qrcode.react";
import { DeckSlide, LabPost, QuizResponse } from "@/lib/types";
import SlideStage from "./SlideStage";
import SlideActivities from "./SlideActivities";
import StrollCharacter, { StrollToggle } from "./StrollCharacter";
import LiveTimer from "./LiveTimer";
import LiveRanking from "./LiveRanking";
import { liveClient } from "@/lib/live/client";
import { ChatToggle, ChatPanel, useChat } from "../chat/ChatRoom";

const noSubscribe = () => () => {};
const emptyUrl = () => "";
const noRanking = () => false;

export default function PresentView({
  sessionId,
  pdfKey,
  page,
  total,
  slide,
  posts,
  responses,
  role,
  reveal,
  onPrev,
  onNext,
  onFirst,
  onLast,
  onToggleReveal,
  onClose,
  webDeck,
  webStep = 0,
  reviewControls,
  readOnly = false,
  reviewing = false,
}: {
  sessionId: string;
  pdfKey: string | null;
  page: number;
  total: number;
  slide: DeckSlide | null;
  posts: LabPost[];
  responses: QuizResponse[];
  role: "teacher" | "student";
  reveal: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  /** 강사 화면만: 처음·끝 한 번에(CLS-94) */
  onFirst?: () => void;
  onLast?: () => void;
  onToggleReveal?: () => void;
  webDeck?: import("@/lib/lecture/webDeck").WebDeck | null;
  webStep?: number;
  /** CLS-60 · 2026-12-07 사용자 「혼자 넘겨볼수있게」: 전체화면도 같은 내 위치를 쓴다 */
  reviewControls?: React.ReactNode;
  readOnly?: boolean;
  /** CLS-91: 복습 화면 — 퀴즈·실습은 열고 랭킹은 닫는다 */
  reviewing?: boolean;
  onClose: () => void;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const chat = useChat();
  const setChatFullscreen = chat?.setFullscreen;
  useEffect(() => {
    setChatFullscreen?.(true);
    return () => setChatFullscreen?.(false);
  }, [setChatFullscreen]);
  const qrDialogRef = useRef<HTMLDialogElement | null>(null);
  // 사용자가 이 슬라이드에서 패널을 접었는지. 슬라이드를 넘기면 다시 열린다.
  // 오른쪽(참여 패널 · QR · 랭킹)을 버튼 하나로 통째로 접고 편다 (2026-12-07 사용자 「오른쪽패널 통쨰로 접었다 폈다 할수있게, QR 숨기기 말고」)
  const [sideOpen, setSideOpen] = useState(true);
  const rankingOn = useSyncExternalStore(
    useCallback((l: () => void) => liveClient(sessionId).subscribe(l), [sessionId]),
    useCallback(() => !!liveClient(sessionId).snapshot().ranking, [sessionId]),
    noRanking);
  const studentUrl = useSyncExternalStore(noSubscribe,
    useCallback(() => `${window.location.origin}/student/${sessionId}`, [sessionId]), emptyUrl);

  const isTeacher = role === "teacher";
  // 웹교안 퀴즈(web-)는 교안 안에서 답하고 응답 수·정답도 거기 보인다 — 패널에 또 띄우지 않는다
  // (2026-12-07 사용자 「이제 참여패널이 의미없는거 아냐?」)
  const hasActivity = (!readOnly || reviewing) && Boolean(slide && (slide.items.some((i) => !i.id.startsWith("web-")) || slide.kind === "lab"));
  const panelOpen = hasActivity && sideOpen;
  const hasSide = hasActivity || (isTeacher && !!studentUrl) || (rankingOn && !reviewing);
  const chatOpen = !!(chat?.enabled && chat.open);

  const close = useCallback(() => {
    if (typeof document !== "undefined" && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    }
    onClose();
  }, [onClose]);

  // 브라우저 전체화면으로 들어가고, ESC 등으로 빠져나오면 발표 모드도 같이 닫는다
  useEffect(() => {
    const el = rootRef.current;
    // 「전체화면 발표」 단추에 초점이 남으면 첫 → 키를 단추 입력으로 보고 무시한다 — 초점을 풀어 바로 넘기게
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    void el?.requestFullscreen?.().catch(() => {
      /* 막혀 있으면 오버레이만으로 진행 */
    });

    const onChange = () => {
      if (!document.fullscreenElement) onClose();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, [onClose]);

  // 발표 중 키보드
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (qrDialogRef.current?.open) return;
      if ((e.target as HTMLElement | null)?.closest('[aria-label="실시간 수업 채팅"]')) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        close();
        return;
      }
      if ((e.target as HTMLElement | null)?.closest("button,a,select,[contenteditable=true]") &&
        (isTeacher || (e.key !== "ArrowLeft" && e.key !== "ArrowRight"))) return;
      if (!isTeacher && !onNext && !onPrev) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " ") {
        e.preventDefault();
        onNext?.();
      }
      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        onPrev?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close, isTeacher, onNext, onPrev]);

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 flex flex-col bg-ink lg:flex-row">
      {/* 슬라이드 무대.
          min-w-0이 없으면 패널을 접어 커진 캔버스 폭이 이 칸의 최소 폭이 되어,
          패널을 다시 열어도 칸이 줄지 않고 패널이 화면 오른쪽 밖으로 밀려난다. */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="relative min-h-0 flex-1 p-3">
          <LiveTimer sessionId={sessionId} role={role} inside />
          <SlideStage
            sessionId={sessionId}
            pdfKey={pdfKey}
            page={page}
            fit="contain"
            canDraw={isTeacher}
            className="h-full w-full"
            webDeck={webDeck}
            webStep={webStep}
            reveal={reveal}
            readOnly={readOnly}
            reviewing={reviewing}
            onWebKey={isTeacher || onNext || onPrev ? (dir) => (dir > 0 ? onNext : onPrev)?.() : undefined}
          />
          {!isTeacher && <StrollCharacter slide={slide} started={!!pdfKey} over />}
        </div>

        {/* 조작 바 */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pb-4 pt-1 text-white/80">
          {!isTeacher && reviewControls}
          {/* CLS-89: 전체화면에는 카드 열이 없어 조작 바에 같은 켬/끔 */}
          {!isTeacher && <StrollToggle dark />}
          {isTeacher ? (
            <>
              {onFirst && (
                <button onClick={onFirst} disabled={page <= 1} title="첫 장으로 — 학생 화면도 같이 넘어가요"
                  className="rounded-full border border-white/25 px-3 py-2 text-sm transition-colors hover:border-white hover:text-white disabled:opacity-25">처음</button>
              )}
              <button
                onClick={onPrev}
                disabled={page <= 1}
                className="rounded-full border border-white/25 px-4 py-2 text-sm transition-colors hover:border-white hover:text-white disabled:opacity-25"
              >
                ← 이전
              </button>
              <span className="tabular-nums text-sm text-white/60">
                {total ? `${page} / ${total}` : "–"}
              </span>
              {(() => {
                const info = webStepInfo(webDeck, slide?.pdfPage ?? page, Boolean(slide?.content), webStep);
                return info && <WebStepDots max={info.max} now={info.now} dark />;
              })()}
              <button
                onClick={onNext}
                disabled={!!total && page >= total}
                className="rounded-full border border-white/25 px-4 py-2 text-sm transition-colors hover:border-white hover:text-white disabled:opacity-25"
              >
                다음 →
              </button>
              {onLast && (
                <button onClick={onLast} disabled={!!total && page >= total} title="마지막 장으로 — 학생 화면도 같이 넘어가요"
                  className="rounded-full border border-white/25 px-3 py-2 text-sm transition-colors hover:border-white hover:text-white disabled:opacity-25">끝</button>
              )}
            </>
          ) : (
            <span className="tabular-nums text-sm text-white/60">
              {total ? `${page} / ${total}` : "대기 중"} · {onNext ? "혼자 보고 있어요" : "강사님을 따라갑니다"}
            </span>
          )}

          {slide && (
            <span className="min-w-0 flex-1 truncate text-sm text-white/50">{slide.title}</span>
          )}

          {isTeacher && slide?.items.some(item => item.hasAnswer ?? item.answers.length > 0) && (
            <button
              onClick={onToggleReveal}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                reveal
                  ? "bg-tendril text-white"
                  : "border border-white/25 hover:border-white hover:text-white"
              }`}
            >
              {reveal ? "정답 숨기기" : "정답 공개"}
            </button>
          )}

          {hasSide && !chatOpen && (
            <button type="button" aria-expanded={sideOpen} onClick={() => setSideOpen((v) => !v)}
              className="rounded-full border border-white/25 px-4 py-2 text-sm text-white transition-colors hover:border-white"
            >
              {sideOpen ? "오른쪽 패널 접기 ▸" : "◂ 오른쪽 패널 펼치기"}
            </button>
          )}

          <ChatToggle />
          <button
            onClick={close}
            className="rounded-full bg-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25"
          >
            나가기 (ESC)
          </button>
        </div>
      </div>

      {/* 오른쪽 끝 칸 — 강사 QR, 그 아래 참여 랭킹(랭킹을 끄면 빠진다).
          CLS-95 · 2026-12-18 사용자 「사이드패널 밑에 빈자리에 채팅창을 넣어버림 되잖아」: 채팅을 열면 따로 열을 만들지 않고
          이 칸 아래 빈자리에 채팅 카드를 넣는다. 칸은 채팅이 읽히게 넓어지고, QR은 가로로 작게 줄어 채팅 자리를 남긴다.
          참여 패널(문항·실습)은 채팅을 여는 동안 잠시 접힌다(CLS-90과 같음).
          CLS-97 · 2026-12-22 사용자 「채팅 두번 누르니까 다시 패널 두개로 나오네」: 참여 패널도 따로 열을 만들지 않고
          같은 칸 QR 아래에 넣는다 — 채팅을 켜도 꺼도 오른쪽은 늘 한 칸 */}
      {(sideOpen || chatOpen) && <aside aria-label={chatOpen ? "학생 입장 안내, 참여 랭킹, 수업 채팅" : panelOpen ? "학생 입장 안내, 참여 패널, 참여 랭킹" : "학생 입장 안내와 참여 랭킹"} className={chatOpen
        ? "flex h-[45dvh] shrink-0 flex-col gap-3 p-3 lg:order-last lg:h-full lg:w-80 lg:border-l lg:border-white/10"
        : panelOpen
          ? "flex max-h-[45dvh] shrink-0 flex-col gap-3 overflow-y-auto p-3 lg:order-last lg:max-h-none lg:h-full lg:w-[22rem] lg:border-l lg:border-white/10"
          : "order-first flex shrink-0 items-start justify-end gap-3 p-3 empty:hidden lg:order-last lg:w-[12.5rem] lg:flex-col lg:items-stretch lg:justify-start lg:border-l lg:border-white/10"}>
        {isTeacher && studentUrl && (chatOpen || panelOpen ? (
          <div id="presentation-join-qr" className="hidden shrink-0 items-center gap-3 rounded-xl border border-line bg-white p-2 text-ink shadow-lg lg:flex">
            <button type="button" aria-label="학생 입장 QR코드 크게 보기" aria-haspopup="dialog" onClick={() => qrDialogRef.current?.showModal()} className="block w-24 shrink-0 rounded-lg focus-visible:outline-2 focus-visible:outline-mocha">
              <QRCodeSVG value={studentUrl} size={192} level="M" marginSize={4} className="h-auto w-full" role="img" aria-label="학생 입장 QR코드" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-bold">스캔하고 수업 참여</p>
              <button type="button" onClick={() => qrDialogRef.current?.showModal()} className="mt-1 text-xs text-mocha underline">크게 보기</button>
              <p className="mt-1 break-all text-xs text-ink-soft">{sessionId}</p>
            </div>
          </div>
        ) : <div id="presentation-join-qr" className="h-fit w-28 shrink-0 rounded-xl border border-line bg-white p-2 text-center text-ink shadow-lg lg:w-full">
          <p className="pt-1 text-xs font-bold">스캔하고 수업 참여</p>
          <button type="button" aria-label="학생 입장 QR코드 크게 보기" aria-haspopup="dialog" onClick={() => qrDialogRef.current?.showModal()} className="block w-full rounded-lg focus-visible:outline-2 focus-visible:outline-mocha">
            <QRCodeSVG value={studentUrl} size={192} level="M" marginSize={4} className="h-auto w-full" role="img" aria-label="학생 입장 QR코드" />
            <span className="block pb-2 text-xs text-mocha underline">크게 보기</span>
          </button>
          <p className="break-all px-1 pb-1 text-xs text-ink-soft">{sessionId}</p>
        </div>)}
        {panelOpen && !chatOpen && (
          <div className="shrink-0 [&>div]:mt-0">
            <SlideActivities
              sessionId={sessionId}
              slide={slide}
              posts={posts}
              responses={responses}
              role={role}
              reveal={reveal}
              publicScreen
              reviewing={reviewing}
            />
          </div>
        )}
        {!reviewing && (chatOpen
          ? <div className="min-h-0 shrink-0 overflow-y-auto empty:hidden lg:max-h-[35%]"><LiveRanking sessionId={sessionId} teacher={isTeacher} inline /></div>
          : <LiveRanking sessionId={sessionId} teacher={isTeacher} inline />)}
        {chatOpen && <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line-strong shadow-md"><ChatPanel card /></div>}
      </aside>}
      {isTeacher && studentUrl && <dialog ref={qrDialogRef} aria-label="학생 입장 QR코드 크게 보기" className="m-auto max-h-[94dvh] w-[min(92vw,600px)] overflow-auto rounded-3xl bg-white p-6 text-center text-ink shadow-xl backdrop:bg-black/70">
        <h2 className="text-xl font-bold">QR코드를 찍고 수업에 참여하세요</h2>
        <QRCodeSVG value={studentUrl} size={512} level="M" marginSize={4} className="mx-auto my-3 h-auto max-h-[60dvh] w-full" role="img" aria-label="학생 입장 QR코드" />
        <p className="break-all text-sm text-ink-soft">참여 코드: <strong>{sessionId}</strong></p>
        <form method="dialog" className="mt-4 flex justify-center"><button autoFocus className="min-h-12 min-w-32 rounded-full bg-ink px-8 py-3 text-base font-semibold text-white hover:bg-mocha-deep">닫기</button></form>
      </dialog>}
    </div>
  );
}
