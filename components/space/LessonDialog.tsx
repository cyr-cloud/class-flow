"use client";

// 마을에서 지금 하는 강의 보기 (GAME-42). 강사가 강의 화면을 열어 두면 여기에 보인다.
// 라이브 강의실(옛 카페) 문 앞에 서도 열린다. 고르면 「공간이동」하듯 그 수업으로 간다(2026-12-02).

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveLesson } from "@/lib/live/villageRules";
import styles from "./SpaceRoom.module.css";

export default function LessonDialog({ last, onClose }: { last: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [list, setList] = useState<LiveLesson[] | null>(null);
  const [message, setMessage] = useState("");
  const [going, setGoing] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/space/lessons", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const d = await r.json();
      if (!r.ok) throw Error(d.message);
      setList(d.lessons);
      setMessage("");
    } catch {
      setMessage("강의 목록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.");
    }
  }, []);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    const first = setTimeout(load, 0);
    // 강사가 막 연 강의도 금방 보이게 5초마다(2026-12-03 사용자 요청, 창이 열려 있을 때만)
    const t = setInterval(() => { if (!document.hidden) void load(); }, 5000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, [load]);

  // 듣던 강의를 맨 위에
  const lessons = list && [...list].sort((a, b) => Number(b.code === last) - Number(a.code === last));
  return (
    <dialog ref={ref} className={styles.look} aria-label="라이브 강의실" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.lessons}>
        <div className={styles.lookTop}>
          <h2>📺 라이브 강의실</h2>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
        </div>
        <div aria-live="polite">
          {message && <p>{message}</p>}
          {!message && !lessons && <p>불러오는 중이에요…</p>}
          {lessons?.length === 0 && <p>지금 라이브 중인 강의가 없어요. 강사님이 강의 화면을 열면 여기에 보여요.</p>}
        </div>
        {!!lessons?.length && (
          <ul>
            {lessons.map((l) => (
              <li key={l.code}>
                <span className={styles.onAir}>라이브</span>
                <div><b>{l.title}</b><small>{l.current} / {l.total}장{l.code === last && " · 듣던 강의"}</small></div>
                {/* 마을은 켜 둔 채 강의를 새 탭으로(2026-12-02 사용자 요청: 마을에 접속한 채 강의 듣기) */}
                <Link href={`/student/${l.code}`} target="_blank" rel="noopener" onClick={() => { setGoing(l.title); setTimeout(() => setGoing(""), 2500); }}>새 탭에서 강의실 열기 ↗</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {going && <div className={styles.warp} role="status"><span aria-hidden="true">📺</span>{going}을(를) 새 탭에서 열었어요. 마을은 그대로 있어요</div>}
    </dialog>
  );
}
