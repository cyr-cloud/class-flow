"use client";

import Link from "next/link";
import { useEffect, useId, useState, type ReactNode } from "react";
import type { ClassPlace } from "@/lib/live/mine";

/** 과정 머리줄(CLS-63). place가 없으면 「따로 연 수업」. onToggle이 있으면 눌러서 접고 편다(CLS-66) */
export default function CourseHeader({ place, count, open, onToggle, controls }: {
  place: ClassPlace | null; count: number; open?: boolean; onToggle?: () => void; controls?: string;
}) {
  const label = (
    <>
      <span aria-hidden className="text-lg">{place ? "📚" : "🗂️"}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] font-semibold tracking-wide text-mute">{place ? "과정" : "과정에 붙지 않은 수업"}</span>
        <span className="block truncate text-[15px] font-bold text-ink">{place ? place.courseTitle : "따로 연 수업"} <span className="text-xs font-normal text-mute">· 수업 {count}개</span></span>
      </span>
    </>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 bg-gardenia/50 px-5 py-3">
      {onToggle ? (
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={controls}
          className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span aria-hidden className={`w-3 shrink-0 text-xs text-mute transition-transform ${open ? "rotate-90" : ""}`}>▶</span>
          {label}
        </button>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{label}</div>
      )}
      {/* CLS-104 · 2026-12-24 사용자 「내강의실-과정 페이지를 눌러야 과정홈으로 들어가지는데 너무 찾기 어려운데?」 — 작은 글자 링크 대신 눈에 띄는 버튼 */}
      {place?.courseHref && (
        <Link href={place.courseHref} className="rounded-full bg-mocha px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-mocha-deep">
          🏠 과정 홈 들어가기
        </Link>
      )}
    </div>
  );
}

// CLS-66 · 2026-12-08 사용자 「상단 폴더를 접기가 가능하게 만들어줘」 — 접은 상태는 이 브라우저에 기억한다
const foldKey = (id: string) => `classflow:fold:${id}`;

export function CourseGroup({ id, place, count, children }: { id: string; place: ClassPlace | null; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const listId = useId();
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- 저장해 둔 접힘 상태는 브라우저에서만 읽을 수 있다
      if (localStorage.getItem(foldKey(id)) === "1") setOpen(false);
    } catch { /* 무시 */ }
  }, [id]);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    try {
      if (next) localStorage.removeItem(foldKey(id)); else localStorage.setItem(foldKey(id), "1");
    } catch { /* 무시 */ }
  };
  return (
    <>
      <CourseHeader place={place} count={count} open={open} onToggle={toggle} controls={listId} />
      <div id={listId} hidden={!open}>{children}</div>
    </>
  );
}
