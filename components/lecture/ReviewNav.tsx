"use client";

// 혼자 넘겨 보기 이동 줄(CLS-60 · CLS-81 · CLS-85). 처음 · ← 이전 · 장 번호(눌러서 장 목록) · 다음 → · 끝.
// CLS-83: 학생 화면 위에 붙은 머리글 안에 둔다 — 긴 가이드 장을 내려 읽어도 늘 보인다.
// CLS-81 · 2026-12-16 사용자 「맨 첫장과 마지막장도 한번에 갈수있게 해주면 좋을듯」. 학생 화면의 혼자 넘겨 보기에서만 쓴다
// CLS-99 · 2026-12-22 사용자 「강사 실시간 수업페이지랑 학생 혼자 넘겨보기 페이지랑 ui 통일좀」: 강사 실시간 수업 화면(TeacherView)도 이 줄을 쓴다
// (강사가 넘기면 학생 화면도 같이 넘어간다). 전체화면 조작 바(PresentView)는 따로다.

import ChapterPicker, { type Chapter } from "./ChapterPicker";

const navBtn = "rounded-full border px-3 py-2 disabled:cursor-default disabled:opacity-40 sm:px-4";

export default function ReviewNav({ page, step, total, webDeck, edges, chapters, onJump, onMove }: {
  page: number; step: number; total: number; webDeck: boolean; chapters: Chapter[];
  edges: { first: boolean; prev: boolean; next: boolean; last: boolean };
  onJump: (no: number) => void; onMove: (dir: number) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      <button type="button" onClick={() => onJump(1)} disabled={!edges.first} title="첫 장으로 (Home)" className={navBtn}>처음</button>
      <button type="button" onClick={() => onMove(-1)} disabled={!edges.prev} className={navBtn}>← 이전</button>
      {/* 장 번호를 누르면 장 목록(CLS-85) — 번호 입력·제목 찾기도 여기서 */}
      <ChapterPicker chapters={chapters} current={page} onPick={onJump} label={`지금 ${page}장${total ? ` / 전체 ${total}장` : ""}. 눌러서 장 목록 열기`}>
        {page}{total ? ` / ${total}` : ""}장{webDeck ? ` · ${step}단계` : ""}
      </ChapterPicker>
      <button type="button" onClick={() => onMove(1)} disabled={!edges.next} className={navBtn}>다음 →</button>
      <button type="button" onClick={() => onJump(total || 1)} disabled={!edges.last} title="마지막 장으로 (End)" className={navBtn}>끝</button>
    </div>
  );
}
