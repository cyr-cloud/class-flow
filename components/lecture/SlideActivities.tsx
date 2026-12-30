"use client";

// 현재 슬라이드에 걸린 것들 — 실습 게시판 바로가기 + 참여요소 문항.
// 강사·학생 화면이 같은 컴포넌트를 쓰고, role로 조작 권한만 갈린다.

import { useState } from "react";
import { DeckSlide, LabPost, QuizResponse } from "@/lib/types";
import QuizItemCard from "./QuizItemCard";
import LabPanel from "./LabPanel";

export default function SlideActivities({
  sessionId,
  slide,
  posts,
  responses,
  role,
  reveal,
  publicScreen = false,
  reviewing = false,
  boardCard = false,
}: {
  sessionId: string;
  slide: DeckSlide | null;
  posts: LabPost[];
  responses: QuizResponse[];
  role: "teacher" | "student";
  reveal: boolean;
  /** 프로젝터로 띄우는 발표 화면 — 학생도 보므로 정답 공개 전 집계를 가린다 */
  publicScreen?: boolean;
  /** CLS-91: 복습 화면 — 퀴즈는 혼자 풀고 «정답 확인»으로 맞춰 본다(랭킹에는 안 들어간다) */
  reviewing?: boolean;
  /** 같은 화면에 결과물 카드(LabBoardButton)가 있으면 그 창을 연다 — 뒤로 가기로 창만 닫힌다(CLS-131) */
  boardCard?: boolean;
}) {
  const [openTab, setOpenTab] = useState<"guide" | "gallery" | null>(null);

  if (!slide) return null;

  // 웹교안 퀴즈(CLS-45)는 학생이 위 교안 슬라이드에서 바로 고른다 — 아래 카드는 강사 화면에만
  // 실습 진행 체크(progress, CLS-58)는 가이드 안 ⭕/❌ 버튼과 목차 배지로 이미 보이므로 아래 카드로 또 그리지 않는다
  // (2026-12-19 사용자 「어차피 가이드 중간에서 체크할 텐데 밑에 선택지는 왜 있어, 다 빼」)
  const items = slide.items.filter((i) => !i.progress && (role !== "student" || !i.id.startsWith("web-")));
  const showLab = slide.kind === "lab";
  const postCount = posts.filter((p) => p.slideNo === slide.slideNo).length;

  // 제목으로 감지한 퀴즈 위치와 실제 참여 문항은 별개다.
  // 그냥 아무것도 안 뜨면 고장난 줄 알게 되므로 강사에게만 이유를 적어준다.
  const missingItems = slide.items.length === 0 && slide.kind === "quiz";
  const showHint = role === "teacher" && missingItems;

  if (!showLab && items.length === 0 && !showHint) return null;

  return (
    <div className="mt-5 space-y-3">
      {showLab && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3 rounded-2xl border border-mocha/30 bg-mocha-tint px-5 py-4">
          <span className="eyebrow text-mocha-deep">실습 {slide.labNo}</span>
          <span className="min-w-0 flex-1 truncate font-medium text-ink">{slide.title}</span>
          {(slide.guide || role === "teacher") && (
            <button
              type="button"
              onClick={() => setOpenTab("guide")}
              className="shrink-0 rounded-full border border-mocha px-4 py-2 text-sm font-medium text-mocha-deep transition-colors hover:bg-mocha hover:text-white"
            >
              {slide.guide ? "실습가이드 보러가기" : "가이드 올리기"}
            </button>
          )}
          <button
            type="button"
            onClick={() => (boardCard ? window.dispatchEvent(new Event("cf-open-lab")) : setOpenTab("gallery"))}
            className="shrink-0 rounded-full bg-mocha px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-mocha-deep"
          >
            결과물 올리기{postCount > 0 && `, ${postCount}`}
          </button>
        </div>
      )}

      {openTab && showLab && (
        <LabPanel
          sessionId={sessionId}
          slide={slide}
          posts={posts}
          role={role}
          startOn={openTab}
          onClose={() => setOpenTab(null)}
        />
      )}

      {showHint && (
        <p className="rounded-2xl border border-dashed border-line-strong bg-paper px-5 py-4 text-sm text-ink-soft">
          퀴즈 페이지를 찾았어요. 학생이 답할 수 있는 문항은 아직 없습니다.{" "}
          PPT의 기존 문제는 <span className="font-medium text-ink">PPT 퀴즈 다시 불러오기</span>로 가져오세요.
          대본으로 새 문제를 추가하려면 <span className="font-medium text-ink">AI로 퀴즈 만들기</span>를 누르세요.
          PDF만 올렸다면 <span className="font-medium text-ink">＋ 퀴즈 문항</span>으로 직접 추가할 수 있어요.
        </p>
      )}

      {items.map((item) => (
        <QuizItemCard
          key={item.id}
          sessionId={sessionId}
          item={item}
          responses={responses}
          role={role}
          reveal={reveal}
          hideTallyBeforeReveal={role === "student" || publicScreen}
          reviewing={reviewing}
        />
      ))}
    </div>
  );
}
