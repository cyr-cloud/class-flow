"use client";

// 학생 화면 상단의 «실습 게시판» — 이 수업의 실습을 한곳에 모아 둔다.
//
// 학생 화면은 강사가 띄운 슬라이드를 따라가서, 강사가 다음으로 넘어가면 앞 실습의
// 갤러리로 갈 길이 없어진다. 늦게 끝낸 학생도 올릴 수 있고, 수업이 끝난 뒤 같은
// 주소로 다시 들어온 학생도 결과물을 볼 수 있게 슬라이드와 무관하게 열어 둔다.

import { useEffect, useRef, useState } from "react";
import { isModalEntry, markPage, pushMark, replaceMark } from "@/lib/lecture/backNav";
import { createPortal } from "react-dom";
import { DeckSlide, LabPost } from "@/lib/types";
import { useLabSlides } from "@/lib/lecture/useDeck";
import Modal from "../board/Modal";
import LabPanel from "./LabPanel";

export default function LabBoardButton({
  sessionId,
  posts,
  currentSlide,
  viewPage,
  onGoTo,
  currentLabNo,
  startOpen,
  role = "student",
}: {
  sessionId: string;
  posts: LabPost[];
  currentSlide: number;
  /** 혼자 보던 장(0이면 강사 따라가기) — 뒤로 가기로 돌아올 자리 */
  viewPage?: number;
  /** 움직이는 교안이면 실습을 누를 때 그 실습 가이드 장으로 간다(CLS-62b) */
  onGoTo?: (slideNo: number) => void;
  /** 지금 보는 장의 실습 번호 — 오른쪽 「결과물 올리기」 칸이 이 실습을 연다(CLS-62c) */
  currentLabNo?: number | null;
  /** 이 장의 실습 결과물 창을 처음에 한 번 연다 — 차시 페이지 실습갤러리에서 올 때(CLS-65) */
  startOpen?: number;
  /** 강사 화면도 같은 자리에 같은 카드를 둔다(CLS-130). 강사는 뒤로 가기 기록을 쓰지 않는다 */
  role?: "student" | "teacher";
}) {
  const labs = useLabSlides(sessionId);
  const [listOpen, setListOpen] = useState(false);
  const [open, setOpen] = useState<DeckSlide | null>(null);
  const anyOpen = listOpen || !!open;

  // 창이 열려 있을 때 뒤로 가기 = 창 닫기(CLS-62b)
  useEffect(() => {
    if (!anyOpen) return;
    const onPop = () => { setListOpen(false); setOpen(null); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [anyOpen]);
  const openList = () => {
    if (role === "student") { markPage(viewPage ?? 0); pushMark({ cfModal: true }); }
    setListOpen(true);
  };
  // CLS-62c · 2026-12-07 사용자 「갤러리 올리기가 오른쪽 배너쪽에 계속 떠있으면 좋을듯」
  const openPanel = (lab: DeckSlide) => {
    if (role === "student") { markPage(viewPage ?? 0); pushMark({ cfModal: true }); }
    setOpen(lab);
  };
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !startOpen) return;
    const lab = labs.find((l) => l.slideNo === startOpen);
    if (!lab) return;
    started.current = true;
    markPage(viewPage ?? startOpen);
    pushMark({ cfModal: true });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 수업 교안을 받아 온 뒤에야 열 실습을 알 수 있다
    setOpen(lab);
  }, [startOpen, labs, viewPage]);
  const closeAll = () => {
    setListOpen(false); setOpen(null);
    if (role === "student" && isModalEntry()) window.history.back();
  };
  const goTo = (slideNo: number) => {
    setListOpen(false); setOpen(null);
    if (isModalEntry()) replaceMark({ cfPage: slideNo }); else pushMark({ cfPage: slideNo });
    onGoTo?.(slideNo);
  };

  const hereLab = currentLabNo != null ? labs.find((l) => l.labNo === currentLabNo) ?? null : null;
  // 교안 안 「결과물 올리기」를 누르면 지금 장의 실습 창을 연다(CLS-121)
  const openHere = useRef(() => {});
  useEffect(() => { openHere.current = () => (hereLab ? openPanel(hereLab) : openList()); });
  useEffect(() => {
    const on = () => openHere.current();
    window.addEventListener("cf-open-lab", on);
    return () => window.removeEventListener("cf-open-lab", on);
  }, []);
  if (labs.length === 0) return null;
  // 가이드가 고쳐지면 열려 있는 화면에도 반영되게 최신 슬라이드를 다시 찾는다
  const opened = open && (labs.find((s) => s.slideNo === open.slideNo) ?? open);

  return (
    <>
      <button
        type="button"
        onClick={openList}
        className="rounded-full border border-line-strong px-4 py-2 text-sm transition-colors hover:border-mocha hover:text-mocha"
      >
        실습 게시판, {labs.length}
      </button>

      {/* 오른쪽에 늘 떠 있는 결과물 올리기 — 실습 장이면 그 실습, 아니면 실습 게시판 목록 */}
      {/* 넓은 화면(1280px~)은 본문이 오른쪽 카드 자리를 비워 두므로 카드로, 좁은 화면은 본문을 덜 가리게 작은 단추 하나로 (LAY-01) */}
      {!anyOpen && createPortal(
        <button type="button" onClick={() => (hereLab ? openPanel(hereLab) : openList())}
          className="fixed bottom-24 right-[max(var(--page-gutter),calc((100vw-var(--page-max))/2))] z-30 rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-semibold text-ink shadow-md hover:border-mocha xl:hidden">
          🖼️ {hereLab ? `실습 ${hereLab.labNo} 결과물 올리기` : `결과물, 실습 ${labs.length}개`}
        </button>,
        document.body,
      )}
      {!anyOpen && createPortal(
        <div className="rail-fixed fixed bottom-24 z-30 hidden rounded-2xl border border-line-strong bg-paper p-3 shadow-md xl:block">
          <p className="text-xs font-bold text-ink">🖼️ 결과물 올리기</p>
          {hereLab ? (
            <button type="button" onClick={() => openPanel(hereLab)} className="mt-2 w-full rounded-full bg-ink px-3 py-2 text-sm font-medium text-white hover:bg-mocha-deep">
              실습 {hereLab.labNo} 결과물 올리기
            </button>
          ) : (
            <p className="mt-1 text-xs leading-relaxed text-mute">실습 장에서는 바로 올릴 수 있어요.</p>
          )}
          <button type="button" onClick={openList} className="mt-2 w-full text-xs text-mocha hover:underline">실습 {labs.length}개 모두 보기 ›</button>
        </div>,
        document.body,
      )}

      {/* 상단 바(sticky)가 자기 층을 만들어서, 그 안에 두면 앱 헤더 밑에 깔린다 — body에 붙인다 */}
      {listOpen && !opened && createPortal(
        <Modal onClose={closeAll}>
          <div className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-ink">실습 게시판</h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {onGoTo ? "실습을 누르면 그 실습 가이드 장으로 가요. 결과물은 오른쪽 단추로 보고 올려요." : "지난 실습도 여기서 가이드를 다시 보고 결과물을 올릴 수 있어요."}
                </p>
              </div>
              <button
                type="button"
                aria-label="실습 게시판 닫기"
                onClick={closeAll}
                className="h-9 w-9 shrink-0 rounded-full border border-line text-xl text-ink-soft hover:bg-gardenia"
              >
                ×
              </button>
            </div>
            <ul className="mt-5 space-y-2">
              {labs.map((lab) => {
                const count = posts.filter((p) => p.slideNo === lab.slideNo).length;
                const now = lab.slideNo === currentSlide;
                return (
                  <li key={lab.slideNo} className="flex items-stretch gap-2">
                    <button
                      type="button"
                      onClick={() => (onGoTo ? goTo(lab.slideNo) : setOpen(lab))}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-line bg-cream px-4 py-3 text-left transition-colors hover:border-mocha"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mocha-tint text-sm font-bold text-mocha-deep">
                        {lab.labNo}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">{lab.title}</span>
                        <span className="mt-0.5 block text-xs text-mute">
                          {onGoTo ? `가이드 장으로 가기, 결과물 ${count}개` : `결과물 ${count}개${lab.guide ? ", 가이드 있음" : ""}`}
                        </span>
                      </span>
                      {now && (
                        <span className="shrink-0 rounded-full bg-mocha px-2.5 py-1 text-xs font-semibold text-white">
                          지금 진행 중
                        </span>
                      )}
                      <span aria-hidden className="shrink-0 text-mute">→</span>
                    </button>
                    {onGoTo && (
                      <button
                        type="button"
                        onClick={() => setOpen(lab)}
                        className="shrink-0 rounded-xl border border-line bg-paper px-3 text-xs font-medium text-ink-soft hover:border-mocha hover:text-mocha"
                      >
                        결과물<br />보기와 올리기
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </Modal>,
        document.body,
      )}

      {opened && createPortal(
        <LabPanel
          sessionId={sessionId}
          slide={opened}
          posts={posts}
          role={role}
          startOn="gallery"
          onClose={closeAll}
        />,
        document.body,
      )}
    </>
  );
}
