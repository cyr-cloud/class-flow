"use client";
import { trackOnce } from "@/lib/analytics";
import VillageStrip from "./lecture/VillageStrip";
import { ChatToggle, ChatRailCard, useChatInRail } from "./chat/ChatRoom";

// 학생용 화면.
// 강사가 넘긴 슬라이드를 자동으로 따라가고, 참여요소가 걸린 슬라이드에서는 직접 눌러 답한다.
// 실습 슬라이드에서는 그 실습의 게시판으로 바로 넘어갈 수 있다.

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import SlideStage from "./lecture/SlideStage";
import SlideActivities from "./lecture/SlideActivities";
import PresentView from "./lecture/PresentView";
import LiveTimer from "./lecture/LiveTimer";
import { AirView } from "./lecture/LiveAir";
import LiveRanking from "./lecture/LiveRanking";
import GuideTocCard from "./lecture/GuideTocCard";
import LabBoardButton from "./lecture/LabBoardButton";
import LecturePdfLink from "./lecture/LecturePdfLink";
import { useSync } from "@/lib/sync/useSync";
import { useCurrentSlide, useDeckState, useLabSlides } from "@/lib/lecture/useDeck";
import LiveStatus from "./lecture/LiveStatus";
import StrollCharacter, { StrollToggle } from "./lecture/StrollCharacter";
import OnboardingModal from "./lecture/OnboardingModal";
import { liveClient, responderId, setReviewing } from "@/lib/live/client";
import { rememberJoinedClass } from "@/lib/live/joined";
import { jumpReview, moveReview, reviewEdges } from "@/lib/lecture/review";
import { useDragMove } from "@/lib/ui/useDragMove";

import LiveReward from "./lecture/LiveReward";
import ReviewNav from "./lecture/ReviewNav";
import PeriodTabs from "./lecture/PeriodTabs";
import { isPeriod } from "@/lib/live/periods";
import ChapterPicker, { chapterList } from "./lecture/ChapterPicker";

// CLS-62 · 2026-12-07 사용자 「내 강의실에선 복습용이 나와야지 사실」 — reviewStart면 처음부터 혼자 넘겨 보기로 연다
const reviewKey = (sessionId: string) => `classflow:review-page:${sessionId}`;
function savedReviewPage(sessionId: string, deckId: string): number {
  try {
    const v = JSON.parse(localStorage.getItem(reviewKey(sessionId)) ?? "null") as { url?: string; page?: number } | null;
    return v?.url === deckId && typeof v.page === "number" ? v.page : 0;
  } catch { return 0; }
}

export default function StudentView({ sessionId, reviewStart = false, reviewPage, reviewLab = false, courseHref = null, courseTitle = null, dayHref = null, dayTitle = null }: { sessionId: string; reviewStart?: boolean; reviewPage?: number; reviewLab?: boolean; courseHref?: string | null; courseTitle?: string | null; dayHref?: string | null; dayTitle?: string | null }) {
  const { state } = useSync(sessionId);
  const { ref: railRef, style: railStyle, handle: railHandle } = useDragMove<HTMLDivElement>("cf-drag-student-rail");
  const chatInRail = useChatInRail();
  // 위에 붙은 머리글 높이 — 오른쪽 카드 열을 그 아래에 둔다(이동 줄이 머리글 안으로 들어가 높이가 바뀐다, CLS-83)
  const headRef = useRef<HTMLElement>(null);
  const [headH, setHeadH] = useState(80);
  useEffect(() => {
    const el = headRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeadH(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // 이 브라우저에서 참여한 수업으로 남긴다 — 나중에 로그인하면 내 강의실로 가져오기 위해(서버로 보내지 않음).
  // 슬라이드가 실제로 올라온 수업만 남긴다(잘못 친 코드는 남기지 않는다).
  const joinedTitle = state.title || state.pdfName || "";
  // 섹션 복습 주소(CLS-137)는 따로 참여한 수업으로 남기지 않는다 — 수업 코드로 한 번만
  const joinable = state.totalSlides > 0 && !isPeriod(sessionId);
  const [accountJoin, setAccountJoin] = useState<"saved" | "guest" | null>(null);
  const [joinNoteHidden, setJoinNoteHidden] = useState(false);
  useEffect(() => {
    if (!joinable) return;
    let name = "";
    try { name = localStorage.getItem(`classflow:chat-name:student:${sessionId}`) ?? ""; } catch { /* 무시 */ }
    rememberJoinedClass({ code: sessionId, title: joinedTitle, responderId: responderId(), name });
    trackOnce("class_join", `class:${sessionId}`); // STAT-01: 세션 코드는 브라우저 표시에만 쓰고 보내지 않는다
    // 로그인했으면 계정의 「내 강의실」에도 남긴다(CLS-43b). 안 했으면 401 — 참여는 그대로, 로그인 안내만
    let alive = true;
    fetch("/api/me/class-joins", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "save", code: sessionId, title: joinedTitle, name, responderId: responderId() }),
    }).then((res) => { if (alive) setAccountJoin(res.ok ? "saved" : res.status === 401 ? "guest" : null); }).catch(() => {});
    return () => { alive = false; };
  }, [sessionId, joinedTitle, joinable]);
  // 참여 랭킹에 내 마을 캐릭터 얼굴을 붙인다. 마을 탭에서 모습을 바꾸고 돌아오면 다시 맞춘다 (로그인 안 했으면 서버가 그냥 넘긴다)
  useEffect(() => {
    if (!joinable) return;
    const sync = () => { void fetch(`/api/live/${encodeURIComponent(sessionId)}/look`, { method: "POST", headers: { "x-responder-id": responderId() } }).catch(() => {}); };
    sync();
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, [sessionId, joinable]);
  const { deck, responses, posts } = useDeckState(sessionId);
  // CLS-60 · 2026-12-07 사용자 「학생 페이지에서도 혼자 넘겨볼수있게 해야지 복습할땐」
  // 내 위치만 보관하고 강사의 실시간 위치는 복귀할 때 그대로 쓴다.
  // 움직이는 교안은 교안 주소로, PDF 교안은 파일 키로 「같은 교안」인지 가린다(CLS-62에서 PDF도 혼자 넘겨 보기)
  const [review, setReview] = useState<{ url: string; page: number; step: number } | null>(null);
  const deckId = state.webDeck?.url ?? state.pdfKey ?? "";
  const total = state.totalSlides;
  // 내 강의실에서 「복습하기」·실습 가이드로 오면 지난번 보던 장(가이드면 그 장, 없으면 1장)부터 혼자 넘겨 본다.
  // CLS-71 · 2026-12-08 사용자 「가이드를 누르면 왜 바로 안들어가지고 잠깐 교안이 떠?」
  // 효과에서 나중에 옮기면 강사님이 멈춘 장이 한 번 그려졌다 — 첫 화면부터 그 장으로 그린다
  const [reviewOpened, setReviewOpened] = useState(false);
  const boot = reviewStart && !reviewOpened && !!deckId && !!total
    ? { url: deckId, page: Math.max(1, Math.min(total, reviewPage || savedReviewPage(sessionId, deckId) || 1)), step: 0 }
    : null;
  const view = review ?? boot;
  const alone = !!deckId && view?.url === deckId;
  const page = alone ? view.page : state.currentSlide;
  const step = alone ? view.step : state.webStep ?? 0;
  // 복습에서는 강사님이 마지막에 공개한 정답도 쓰지 않는다 — 문항마다 «정답 확인»으로 본다(CLS-91)
  const reveal = !reviewStart && page === state.currentSlide && state.revealAnswer;
  // CLS-86 · 2026-12-16 사용자 「복습 때는 입력 안 되는 게 좋을 것 같아, 대신 안내를 제대로 넣어놔」:
  // 실시간 중 혼자 볼 때는 강사님과 같은 장에서만 답한다.
  // CLS-91 · 2026-12-18 사용자 「미션이나 갤러리 제출이 수업 끝나고도 가능해야할거같은데 그냥 복습페이지에서도 상호작용 풀어주는게 나으려나?」
  // → 복습에서는 실습 결과물·퀴즈를 열고(«복습» 표시, 랭킹 제외), 설문·워드클라우드·채팅·반응·랭킹은 닫는다
  const canAnswer = !reviewStart && page === state.currentSlide;
  useEffect(() => {
    setReviewing(sessionId, reviewStart);
    return () => setReviewing(sessionId, false);
  }, [sessionId, reviewStart]);
  const slide = useCurrentSlide(sessionId, page);
  // 이 장에 퀴즈·설문·워드클라우드가 있는가(교안 안 퀴즈 포함) — 답할 수 없을 때 안내를 띄운다
  const hasPoll = slide?.content?.type === "survey" || slide?.content?.type === "wordcloud" || slide?.content?.type === "form";
  const hasQuestion = !!slide && (slide.items.length > 0 || hasPoll);
  const hasQuiz = !!slide && slide.items.some((i) => !i.progress);
  const move = useCallback((dir: number) => {
    setReview((prev) => {
      if (!prev || prev.url !== deckId) return prev;
      if (state.webDeck) return { ...prev, ...moveReview(state.webDeck, deck?.slides ?? [], prev, dir) };
      return { ...prev, page: Math.max(1, Math.min(total || 1, prev.page + (dir > 0 ? 1 : -1))), step: 0 };
    });
  }, [deck, deckId, state.webDeck, total]);
  // 처음·끝·장 번호로 가기(CLS-81). 혼자 넘겨 보기에서만 보이니 강사님 화면·다른 학생에게는 영향이 없다
  const jump = useCallback((no: number) => {
    setReview((prev) => (!prev || prev.url !== deckId ? prev : { ...prev, ...jumpReview(no, total || 1) }));
  }, [deckId, total]);
  const edges = reviewEdges(state.webDeck, deck?.slides ?? [], { page, step }, total || 1);
  const chapters = useMemo(() => chapterList(total, deck?.slides ?? []), [total, deck]);
  const toggleReview = () => setReview(alone ? null : deckId ? { url: deckId, page: state.currentSlide || 1, step: state.webStep ?? 0 } : null);
  // 첫 화면에 그린 시작 장을 넘김 상태로 넘겨받는다(화면은 이미 그 장이라 바뀌는 게 없다)
  const bootPage = boot?.page ?? 0;
  useEffect(() => {
    if (!bootPage || !deckId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReview((prev) => prev ?? { url: deckId, page: bootPage, step: 0 });
    setReviewOpened(true);
  }, [bootPage, deckId]);
  useEffect(() => {
    if (!alone) return;
    try { localStorage.setItem(reviewKey(sessionId), JSON.stringify({ url: deckId, page })); } catch { /* 무시 */ }
  }, [alone, deckId, page, sessionId]);
  // 실습 게시판에서 가이드 장으로 건너뛰기(CLS-62b) — 혼자 넘겨 보기로 그 장을 연다
  const goToSlide = useCallback((no: number) => {
    if (deckId) setReview({ url: deckId, page: Math.max(1, Math.min(total || no, no)), step: 0 });
  }, [deckId, total]);
  useEffect(() => {
    const on = (e: Event) => goToSlide((e as CustomEvent<number>).detail);
    window.addEventListener("cf-open-slide", on);
    return () => window.removeEventListener("cf-open-slide", on);
  }, [goToSlide]);
  // 뒤로 가기로 돌아온 기록 칸에 적힌 장을 다시 연다
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const mark = e.state as { cfPage?: unknown; cfLive?: unknown } | null;
      if (typeof mark?.cfPage === "number" && deckId) setReview({ url: deckId, page: mark.cfPage, step: 0 });
      else if (mark?.cfLive === true && !reviewStart) setReview(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [deckId, reviewStart]);
  const hasLabs = useLabSlides(sessionId).length > 0;
  // 마을을 쓸 수 있는 사람만 (GAME-46)
  const [presenting, setPresenting] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState("");
  const stopPresenting = useCallback(() => setPresenting(false), []);

  useEffect(() => {
    if (!alone || presenting) return;
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if ((e.target as HTMLElement)?.closest('input,textarea,select,[contenteditable=true],[role="dialog"],[aria-label="실시간 수업 채팅"]')) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); move(e.key === "ArrowRight" ? 1 : -1); }
      else if (e.key === "Home" || e.key === "End") { e.preventDefault(); jump(e.key === "Home" ? 1 : total || 1); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [alone, presenting, move, jump, total]);
  const reviewControls = !!deckId && <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
    {alone && <ReviewNav page={page} step={step} total={total} webDeck={!!state.webDeck} edges={edges} chapters={chapters} onJump={jump} onMove={move} />}
    {/* 따라가는 중에도 장 목록을 열 수 있다 — 고르면 혼자 넘겨 보기로 그 장을 연다(CLS-85) */}
    {!alone && !!total && <ChapterPicker chapters={chapters} current={page} onPick={goToSlide} label="장 목록 열기, 고르면 혼자 넘겨 보기로 그 장을 열어요">장 목록</ChapterPicker>}
    {alone && !reviewStart && <span className="text-mute">강사님은 {state.currentSlide}장</span>}
    {!isPeriod(sessionId) && <button type="button" aria-pressed={alone} onClick={toggleReview} className="rounded-full border px-4 py-2 text-ink-soft">{alone ? (reviewStart ? "실시간 수업 따라가기" : "강사님 화면으로 돌아가기") : "혼자 넘겨 보기"}</button>}
  </div>;

  return (
    <div className="min-h-screen bg-cream" style={{ "--lesson-head": `${headH}px` } as CSSProperties}>
      <LiveTimer sessionId={sessionId} role="student" />
      {/* 오른쪽 열 떠 있는 카드: 참여 랭킹 → 가이드 장 목차(CLS-74) 순서로 쌓는다. 결과물 올리기 카드(bottom-24) 위에서 멈춘다 */}
      {/* 열째 끌어서 옮길 수 있다 — 위 손잡이(2026-12-10 사용자 「모달은 드래그해서 옮길수 있도록 해줘」).
          손잡이는 오른쪽 끝에 — 좁은 화면에서 «🏆 랭킹»·«📑 목차» 버튼만 있을 때 그 위에 오도록 */}
      {/* 머리글이 이동 줄로 높아지면 열도 그만큼 내려간다(--lesson-head = 머리글 높이) */}
      <div ref={railRef} style={railStyle} className={`rail-fixed pointer-events-none fixed top-[calc(6rem+var(--lesson-head))] z-30 flex max-h-[calc(100svh-6rem-var(--lesson-head)-1rem)] flex-col items-end gap-1.5 xl:max-h-[calc(100svh-6rem-var(--lesson-head)-15rem)] ${chatInRail ? "h-[calc(100svh-6rem-var(--lesson-head)-15rem)]" : ""}`}>
        <span {...railHandle} aria-hidden className="pointer-events-auto mr-2.5 flex h-3 w-14 select-none items-center justify-center self-end rounded-full bg-line-strong/70 hover:bg-mocha/60"><span className="h-0.5 w-6 rounded-full bg-paper" /></span>
        <div className={`flex min-h-0 w-full flex-col items-end gap-3 ${chatInRail ? "flex-1" : ""}`}>
          {/* CLS-82: 채팅은 이 열 안의 카드로 연다(본문 폭은 그대로). 여는 동안 랭킹·목차는 잠시 빠진다 */}
          <ChatRailCard />
          {!chatInRail && <>{!reviewStart && <LiveRanking sessionId={sessionId} docked />}
          <GuideTocCard /></>}
          {/* CLS-89: 걷는 캐릭터 켬/끔은 오른쪽 카드 열 맨 아래 한 줄 */}
          <StrollToggle />
        </div>
      </div>
      {/* 강사 화면과 같은 짜임 — 배지 + 진행 상황 + 큰 제목 */}
      <header ref={headRef} className="sticky top-24 z-20 border-b border-line-strong bg-paper">
        <div className="page-x flex flex-wrap items-center gap-x-4 gap-y-3 py-5">
          <div className="min-w-0">
            {/* CLS-104b · 2026-12-24 사용자 「차라리 노션처럼 경로 표시하는건? 새싹 AX 2기 / 3주차 1일 이런식으로」 — 과정 이름을 누르면 과정 홈, 날짜를 누르면 그 차시 페이지 */}
            {courseHref && courseTitle && (
              <nav aria-label="수업 경로" className="mb-2 flex min-w-0 flex-wrap items-center gap-1.5 text-sm text-ink-soft">
                <a href={courseHref} target="_blank" rel="noopener" className="truncate font-semibold text-mocha underline-offset-2 hover:underline">📚 {courseTitle}</a>
                {dayTitle && <>
                  <span aria-hidden className="text-mute">/</span>
                  {dayHref
                    ? <a href={dayHref} target="_blank" rel="noopener" className="truncate tabular-nums underline-offset-2 hover:text-mocha hover:underline">{dayTitle}</a>
                    : <span className="truncate tabular-nums">{dayTitle}</span>}
                </>}
              </nav>
            )}
            <p className="flex items-center gap-2">
              <span className="rounded-full bg-mocha px-2.5 py-1 text-xs font-semibold text-white">
                수업 참여
              </span>
              {/* 혼자 볼 때는 아래 이동 줄에 장 번호가 있다 — 두 번 쓰지 않는다 */}
              {!alone && <span className="tabular-nums text-xs text-mute">
                {state.totalSlides ? `${page} / ${state.totalSlides}장` : "대기 중"}
              </span>}
              {slide?.title && <span className="min-w-0 truncate text-xs font-medium text-ink-soft">{slide.title}</span>}
            </p>
            {/* 강사 화면과 같은 수업 제목 — 지금 슬라이드 제목은 위 작은 줄에 둔다 */}
            <h1 className="mt-2 truncate text-2xl font-bold leading-tight text-ink">
              {state.title || state.pdfName || "강의를 기다리는 중"}
            </h1>
          </div>
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
            <ChatToggle />
            <LabBoardButton sessionId={sessionId} posts={posts} currentSlide={state.currentSlide} viewPage={alone ? page : 0} onGoTo={state.webDeck ? goToSlide : undefined} currentLabNo={slide?.labNo ?? null} startOpen={reviewLab ? reviewPage : undefined} />
            {/* 움직이는 교안만으로 연 수업은 교안 폴더의 PDF를 내려받는다(CLS-47) */}
            {state.pdfKey?.startsWith("/lectures/") && state.webDeck && <LecturePdfLink sessionId={sessionId} deckUrl={state.webDeck.url} title={state.title || state.pdfName || state.webDeck.title || "교안"} />}
            {state.pdfKey && !state.pdfKey.startsWith("/lectures/") && <button disabled={exporting} onClick={async () => {
              setExporting(true); setDownloadNotice("PDF를 만드는 중이에요…");
              try {
                const { downloadLessonPdf } = await import("@/lib/lecture/exportLessonPdf");
                const result = await downloadLessonPdf(liveClient(sessionId).snapshot());
                setTimeout(() => URL.revokeObjectURL(result.url), 60000);
                setDownloadNotice(`${result.total}쪽 PDF 다운로드를 시작했어요. 추가 페이지와 현재 참여 결과도 포함돼요.`);
              } catch (error) { setDownloadNotice(error instanceof Error ? error.message : "PDF를 내려받지 못했어요."); }
              finally { setExporting(false); }
            }} className="rounded-full border border-line-strong px-4 py-2 text-sm disabled:opacity-40">{exporting ? "PDF 만드는 중…" : "수업 PDF 다운로드"}</button>}
            <button
              type="button"
              onClick={() => setOnboardingOpen(true)}
              className="rounded-full px-3 py-2 text-sm text-mute transition-colors hover:bg-gardenia hover:text-ink"
            >
              사용법
            </button>
            {state.pdfKey && (
              <button
                onClick={() => setPresenting(true)}
                className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-mocha-deep"
              >
                전체화면
              </button>
            )}
          </div>
        </div>
        {/* CLS-83 · 2026-12-16 사용자 「이전/다음/처음/끝 버튼은 fixed된 부분에 넣어야 할 것 같아. 가이드 같은 경우 스크롤하면 다음 버튼이 안 보여」
            — 이동 줄을 위에 붙은 머리글 안으로. 오른쪽 카드 열과 겹치지 않게 넓은 화면에서는 그 자리를 비운다 */}
        {reviewControls && <div className="page-x page-rail border-t border-line pb-3 pt-2"><PeriodTabs sessionId={sessionId} periods={state.periods} periodId={state.periodId} review={reviewStart} />{reviewControls}</div>}
      </header>
      <VillageStrip />

      {/* 넓이: 공통 여백 + 떠 있는 카드 자리, 슬라이드는 화면 높이에 맞춘 폭·가이드 장은 본문 폭 전체 (LAY-01) */}
      <main className="page-x page-rail py-8">
        <LiveStatus sessionId={sessionId} />
        {!reviewStart && <AirView sessionId={sessionId} />}
        {accountJoin && !joinNoteHidden && (
          <p className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-paper px-4 py-2.5 text-xs text-ink-soft ring-1 ring-line">
            {accountJoin === "saved"
              ? <span>로그인되어 있어서 이 수업이 마이페이지 〈내 강의실〉에 저장돼요. 언제든 지울 수 있어요.</span>
              : <span>로그인하면 다른 기기에서도 이 수업을 다시 볼 수 있어요. <a href={`/login?next=${encodeURIComponent(`/student/${sessionId}`)}`} className="font-medium text-mocha underline underline-offset-2">로그인</a> (선택)</span>}
            <button type="button" onClick={() => setJoinNoteHidden(true)} className="ml-auto text-mute hover:text-ink" aria-label="안내 닫기">닫기</button>
          </p>
        )}
        {downloadNotice && <p role="status" className="mb-4 text-sm text-mocha">{downloadNotice}</p>}
        {!state.pdfKey ? (
          // updatedAt이 0이면 이 코드로 열린 수업 자체가 없다는 뜻
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong bg-paper text-center">
            {state.updatedAt === 0 ? (
              <>
                {/* 수업 링크의 「실시간 수업 들어가기」로 오면 강사가 슬라이드를 올리기 전일 수 있다 (CLS-42) — 틀린 코드처럼 말하지 않는다 */}
                <p className="text-ink-soft">
                  강사님이 아직 수업 화면을 열지 않았어요.
                </p>
                <p className="text-xs text-mute">열리면 이 화면이 저절로 바뀌어요. 코드를 직접 입력했다면 <span className="font-mono text-ink">{sessionId}</span>가 맞는지 확인해 주세요.</p>
                <Link
                  href="/"
                  className="rounded-full border border-line-strong px-4 py-2 text-sm text-ink-soft transition-colors hover:border-mocha hover:text-mocha"
                >
                  코드 다시 입력
                </Link>
              </>
            ) : (
              <p className="text-mute">강사님이 슬라이드를 준비 중이에요…</p>
            )}
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-line bg-paper p-3">
            {reviewStart && (hasPoll || hasQuiz) && <p role="note" className="mb-3 rounded-xl bg-gardenia px-4 py-3 text-sm text-ink-soft">
              {hasPoll
                ? "설문과 워드클라우드는 실시간 수업에서만 참여할 수 있어요. 복습에서는 결과만 볼 수 있어요."
                : "복습 풀이예요. 답을 고른 뒤 «정답 확인»으로 맞춰 보세요. 복습에서 낸 답은 참여 랭킹과 발자국에 들어가지 않아요."}
            </p>}
            {!reviewStart && !canAnswer && hasQuestion && <p role="note" className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-gardenia px-4 py-3 text-sm text-ink-soft">
              <span>지금은 혼자 보는 중이라 이 장에는 답할 수 없어요. 강사님이 이 장을 띄우면 참여할 수 있어요{state.currentSlide ? ` (지금 강사님은 ${state.currentSlide}장)` : ""}.</span>
              <button type="button" onClick={toggleReview} className="rounded-full border border-line-strong bg-paper px-3 py-1.5 text-ink hover:border-mocha">강사님 화면으로 돌아가기</button>
            </p>}
            <SlideStage
              sessionId={sessionId}
              pdfKey={state.pdfKey}
              page={page}
              webDeck={state.webDeck}
              webStep={step}
              onWebKey={alone ? move : undefined}
              readOnly={!canAnswer}
              reviewing={reviewStart}
              reveal={reveal}
            />
          </div>
        )}

        <StrollCharacter slide={slide} started={!!state.pdfKey && !presenting} />
        <LiveReward sessionId={sessionId} slide={slide} responses={responses} reveal={reveal} />

        {(canAnswer || reviewStart) && <SlideActivities
          key={state.periodId ?? "one"}
          boardCard
          sessionId={sessionId}
          slide={slide}
          posts={posts}
          responses={responses}
          role="student"
          reveal={reveal}
          reviewing={reviewStart}
        />}

        <p className="mt-6 text-center text-xs text-mute">
          {deckId ? (alone ? (reviewStart ? "복습 중이에요. 위 이전과 다음 버튼, ← → 키, 장 번호를 눌러 여는 장 목록으로 넘겨 보세요. 퀴즈는 혼자 풀어 볼 수 있고, 실습 결과물도 올릴 수 있어요(«복습 제출»로 표시돼요). 보던 장은 다음에 열 때 이어져요." : "위 이전과 다음 버튼, ← → 키, 장 목록으로 혼자 넘겨 보세요. 퀴즈 참여는 강사님 화면으로 돌아가서 해요.") : "강사님을 따라 보고 있어요. 복습할 때는 혼자 넘겨 보기를 눌러 주세요.") : "화면은 강사님을 따라 자동으로 넘어가요."}{hasLabs && " 지난 실습은 위 «실습 게시판»에서 올릴 수 있어요."}
        </p>
      </main>

      {presenting && (
        <PresentView
          sessionId={sessionId}
          pdfKey={state.pdfKey}
          page={page}
          total={state.totalSlides}
          webDeck={state.webDeck}
          webStep={step}
          slide={slide}
          posts={posts}
          responses={responses}
          role="student"
          reveal={reveal}
          reviewControls={reviewControls}
          readOnly={!canAnswer}
          reviewing={reviewStart}
          onPrev={alone ? () => move(-1) : undefined}
          onNext={alone ? () => move(1) : undefined}
          onClose={stopPresenting}
        />
      )}

      <OnboardingModal role="student" open={onboardingOpen} onOpenChange={setOnboardingOpen} />
    </div>
  );
}

