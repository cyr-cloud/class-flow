"use client";

// 혼자 넘겨 보기 이동 줄(CLS-60 · CLS-81). 처음 · ← 이전 · 장 번호(눌러서 입력) · 다음 → · 끝.
// CLS-81 · 2026-12-16 사용자 「맨 첫장과 마지막장도 한번에 갈수있게 해주면 좋을듯」. 학생 화면의 혼자 넘겨 보기에서만 쓴다
// (강사 진행 화면에는 붙이지 않는다 — 강사가 누르면 학생 화면이 한꺼번에 넘어간다).

import { useState } from "react";

const navBtn = "rounded-full border px-3 py-2 disabled:cursor-default disabled:opacity-40 sm:px-4";

export default function ReviewNav({ page, step, total, webDeck, edges, onJump, onMove }: {
  page: number; step: number; total: number; webDeck: boolean;
  edges: { first: boolean; prev: boolean; next: boolean; last: boolean };
  onJump: (no: number) => void; onMove: (dir: number) => void;
}) {
  const [typing, setTyping] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
      <button type="button" onClick={() => onJump(1)} disabled={!edges.first} title="첫 장으로 (Home)" className={navBtn}>처음</button>
      <button type="button" onClick={() => onMove(-1)} disabled={!edges.prev} className={navBtn}>← 이전</button>
      {typing && total ? (
        <form className="flex items-center gap-1 tabular-nums" onSubmit={(e) => { e.preventDefault(); const v = Number(new FormData(e.currentTarget).get("no")); if (v) onJump(v); setTyping(false); }}>
          <input name="no" type="number" min={1} max={total} defaultValue={page} autoFocus aria-label={`갈 장 번호 (1~${total})`}
            onBlur={() => setTyping(false)} onKeyDown={(e) => { if (e.key === "Escape") setTyping(false); }}
            className="w-16 rounded-lg border border-line-strong px-2 py-1 text-center" />
          <span>/ {total}장</span>
        </form>
      ) : (
        <button type="button" onClick={() => total && setTyping(true)} title="눌러서 장 번호로 바로 가기" className="rounded-lg px-1.5 py-1 tabular-nums hover:bg-cream"
          aria-label={`지금 ${page}장${total ? ` / 전체 ${total}장` : ""}. 눌러서 장 번호로 가기`}>
          {page}{total ? ` / ${total}` : ""}장{webDeck ? ` · ${step}단계` : ""}
        </button>
      )}
      <button type="button" onClick={() => onMove(1)} disabled={!edges.next} className={navBtn}>다음 →</button>
      <button type="button" onClick={() => onJump(total || 1)} disabled={!edges.last} title="마지막 장으로 (End)" className={navBtn}>끝</button>
    </div>
  );
}
