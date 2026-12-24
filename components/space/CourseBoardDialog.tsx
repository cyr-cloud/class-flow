"use client";

// 오피스 「내 과정」 게시판 창(GAME-285, 2026-12-24 사용자 「내가 참여하고 있는 과정 목록을 보여주는 게시판 … 바로 눌러서 과정홈 들어가게」).
// 서버(/api/me/course-board)가 로그인한 본인 과정만 내려준다. 누르면 과정 홈을 새 탭으로.

import { useEffect, useRef, useState } from "react";
import { nextDayText, type CourseBoardItem } from "@/lib/course/courseBoard";
import styles from "./CourseBoard.module.css";

type State = { status: "loading" } | { status: "ok"; courses: CourseBoardItem[] } | { status: "error"; message: string };

export default function CourseBoardDialog({ onClose, load = loadCourseBoard }: { onClose: () => void; load?: () => Promise<State> }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ status: "loading" });
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  useEffect(() => {
    let alive = true;
    void load().then((s) => { if (alive) setState(s); });
    return () => { alive = false; };
  }, [load]);
  return (
    <dialog ref={ref} className={styles.dialog} onClose={onClose} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <button type="button" className={styles.close} aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      <h2>📌 내 과정</h2>
      <p className={styles.sub}>내가 참여하고 있는 과정이에요. 누르면 과정 홈이 새 탭으로 열려요.</p>
      {state.status === "loading" && <p className={styles.wait}>불러오는 중…</p>}
      {state.status === "error" && <p className={styles.wait}>{state.message}</p>}
      {state.status === "ok" && (state.courses.length ? (
        <ul className={styles.list}>
          {state.courses.map((c) => (
            <li key={c.slug}>
              <a href={c.href} target="_blank" rel="noopener" className={styles.item}>
                <span className={styles.top}><b>{c.title}</b><span className={styles.role} data-role={c.role}>{c.roleLabel}</span></span>
                <span className={styles.meta}>{[c.org, c.ready ? nextDayText(c.nextDay) : "준비 중 · 수업 관리로 열려요"].filter(Boolean).join(" · ")}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : <p className={styles.wait}>참여 중인 과정이 없어요</p>)}
    </dialog>
  );
}

export async function loadCourseBoard(): Promise<State> {
  try {
    const res = await fetch("/api/me/course-board", { cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { status: "error", message: typeof data.message === "string" ? data.message : "과정을 불러오지 못했어요." };
    return { status: "ok", courses: Array.isArray(data.courses) ? data.courses : [] };
  } catch { return { status: "error", message: "과정을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요." }; }
}
