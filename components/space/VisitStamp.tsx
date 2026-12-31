"use client";

// 마을 출석 달력 (GAME-51). 그날 처음 들어오면 열리고, 위쪽 「출석」 버튼으로 다시 볼 수 있다.

import { useEffect, useRef, useState } from "react";
import type { Visit } from "@/lib/footprints/level";
import { footprintsChanged } from "@/lib/footprints/changed";
import styles from "./Quiz.module.css";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"];

export default function VisitStamp({ open, onOpen, onClose, onInvite }: { open: boolean; onOpen: () => void; onClose: () => void; /** 친구 초대 창 열기(GAL-17) */ onInvite?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const ok = useRef<HTMLButtonElement>(null);
  const [visit, setVisit] = useState<Visit | null>(null);
  const [failed, setFailed] = useState(false);
  const opening = useRef(onOpen);
  useEffect(() => { opening.current = onOpen; });
  // 들어올 때 한 번 찍고, 달력을 다시 열 때마다 새로 읽는다(자정을 넘겼으면 그때 찍힌다)
  useEffect(() => {
    let alive = true;
    fetch("/api/space/visit", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => {
        if (!alive) return;
        setFailed(false);
        // 첫 출석을 찍고 열리면서 다시 읽은 값이 「오늘 받은 발자국」을 지우지 않게 한다
        setVisit((v) => (v?.first && v.today === d.visit.today ? v : d.visit));
        if (d.visit.first) { opening.current(); footprintsChanged(); }
      })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [open]);
  useEffect(() => { if (open && !ref.current?.open) ref.current?.showModal(); }, [open]);
  useEffect(() => { if (open && visit) ok.current?.focus(); }, [open, visit]);
  if (!open) return null;
  const [year, month, today] = (visit?.today ?? "2026-01-01").split("-").map(Number);
  const blank = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const got = visit ? visit.gained + visit.bonus + visit.full : 0, count = visit?.days.length ?? 0;
  const perfect = !!visit && count === today, rest = visit ? visit.size - today : 0;
  return (
    <dialog ref={ref} className={styles.stamp} aria-label="출석 달력" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.stampTop}>
        <h2>{visit ? `${month}월 출석` : "출석"}</h2>
        {got > 0 && <b>발자국 +{got} 🐾</b>}
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>
      {!visit && <p>{failed ? "출석을 확인하지 못했어요. 잠시 뒤 다시 열어 주세요." : "불러오는 중…"}</p>}
      {visit && <>
        <ol className={styles.week} aria-hidden="true">{WEEK.map((w) => <li key={w}>{w}</li>)}</ol>
        <ol className={styles.month}>
          {Array.from({ length: visit.size }, (_, i) => {
            const day = i + 1, on = visit.days.includes(day);
            return (
              <li key={day} style={i ? undefined : { gridColumnStart: blank + 1 }} data-on={on} data-today={day === today} data-past={day < today} data-new={day === today && visit.first} aria-label={`${day}일${on ? " 출석" : ""}`}>
                <span>{day}</span>{on && <i aria-hidden="true">🐾</i>}
              </li>
            );
          })}
        </ol>
        {visit.full > 0 ? <p className={styles.stampWin}>🎉 이번 달 개근! 선물 +{visit.full}</p> : visit.bonus > 0 && <p className={styles.stampWin}>도장 {count}개를 모았어요! 선물 +{visit.bonus}</p>}
        <ul className={styles.gifts}>
          <li><span>매일</span><b>+2</b></li>
          <li><span>{Math.floor(count / 7) < Math.floor(visit.size / 7) ? `도장 7개마다, ${7 - (count % 7)}개 남음` : "도장 7개마다, 모두 받음"}</span><b>+5</b></li>
          <li data-off={!perfect}><span>한 달 개근{perfect && !rest ? ", 받음" : perfect ? `, ${rest}일 남음` : ", 다음 달에 도전"}</span><b>+20</b></li>
        </ul>
        {onInvite && <button type="button" className={styles.stampInvite} onClick={onInvite}><span>🎁 친구를 초대하면 둘 다 발자국을 받아요</span><b>초대하기</b></button>}
        <button type="button" ref={ok} className={styles.stampOk} onClick={() => ref.current?.close()}>확인</button>
      </>}
    </dialog>
  );
}
