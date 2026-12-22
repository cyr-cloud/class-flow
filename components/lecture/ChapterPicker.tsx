"use client";

// 학생 장 목차(CLS-85 · 2026-12-16 학생 QA 「복습할 때 다른 장을 보고 싶을 수 있으니 강사 화면처럼 목차로 바로 이동」).
// 교안 전체의 장 번호·제목(실습·퀴즈 표시)을 펼쳐 고르면 그 장 0단계로 간다. 장 번호를 쳐서 가거나 제목 일부로 찾을 수도 있다.
// 학생 화면에서 고르면 「혼자 넘겨 보기」가 되고 강사님 화면·다른 학생 화면은 움직이지 않는다.
// 강사 실시간 수업 화면도 같은 목록을 쓴다(CLS-99) — 강사가 고르면 학생 화면도 그 장으로 넘어간다.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { filterChapters, type Chapter } from "@/lib/lecture/chapters";
export { chapterList, type Chapter } from "@/lib/lecture/chapters";

export default function ChapterPicker({ chapters, current, onPick, children, label, className = "", dark = false }: {
  chapters: Chapter[]; current: number; onPick: (no: number) => void; children: ReactNode; label: string; className?: string; dark?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // 화면 아래쪽(전체화면 조작 바)에서 열면 위로 편다
  const [up, setUp] = useState(false);
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  const shown = useMemo(() => filterChapters(chapters, query), [chapters, query]);
  // 열면 지금 장이 보이게 내린다
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "center" });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setOpen(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);
  const pick = (no: number) => { setOpen(false); setQuery(""); onPick(no); };
  return (
    <div className={`relative ${className}`}>
      <button type="button" aria-expanded={open} aria-haspopup="dialog" aria-label={label} title="눌러서 장 목록 · 장 번호로 바로 가기"
        onClick={(e) => { setUp(e.currentTarget.getBoundingClientRect().top > window.innerHeight / 2); setOpen((v) => !v); }}
        className={`rounded-full border px-3 py-2 tabular-nums sm:px-4 ${dark ? "border-white/25 text-white hover:border-white" : "border-line-strong bg-paper text-ink hover:border-mocha"}`}>
        {children}
      </button>
      {open && <>
        <button type="button" aria-label="장 목록 닫기" tabIndex={-1} onClick={() => setOpen(false)} className="fixed inset-0 z-40 cursor-default" />
        <div role="dialog" aria-label="장 목록" className={`absolute left-1/2 z-50 w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl border border-line-strong bg-paper p-3 text-left text-ink shadow-xl ${up ? "bottom-full mb-2" : "top-full mt-2"}`}>
          <form onSubmit={(e) => { e.preventDefault(); const first = shown[0]; if (first) pick(first.no); }}>
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} aria-label="장 번호나 제목으로 찾기"
              placeholder={`장 번호(1~${chapters.length})나 제목 일부`} className="w-full rounded-lg border border-line-strong px-3 py-2 text-sm" />
          </form>
          <ol ref={listRef} className="mt-2 max-h-[min(60vh,28rem)] overflow-y-auto">
            {shown.map((c) => (
              <li key={c.no}>
                <button type="button" aria-current={c.no === current} onClick={() => pick(c.no)}
                  className={`flex w-full items-baseline gap-2 rounded-lg px-2 py-1.5 text-left text-sm ${c.no === current ? "bg-mocha-tint font-semibold text-mocha-deep" : "hover:bg-cream"}`}>
                  <span className="w-8 shrink-0 text-right tabular-nums text-mute">{c.no}</span>
                  <span className="min-w-0 flex-1 truncate">{c.title || `${c.no}장`}</span>
                  {c.lab != null && <span className="shrink-0 rounded bg-tendril-tint px-1.5 text-[11px] text-tendril-deep">실습 {c.lab}</span>}
                  {!!c.quiz && <span className="shrink-0 rounded bg-viola-tint px-1.5 text-[11px] text-viola-deep">퀴즈</span>}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="px-2 py-3 text-sm text-mute">맞는 장이 없어요.</li>}
          </ol>
        </div>
      </>}
    </div>
  );
}
