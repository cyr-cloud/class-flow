"use client";

// 집중 타이머의 동작(GAME-155)을 화면과 떼어 낸 것. 훈련장 FocusBar와 배움 오솔길 문제 화면(PRAC-25)이 함께 쓴다.
// 마을 집중과 같은 기록(/api/space/focus → 명예의 전당 집중왕)에 쌓인다.
//  - 마을(다른 탭)에서 이미 집중 중이면 그 남은 시간을 보여 주기만 한다 — 기록은 마을이 하고 있다(두 번 세지 않게)
//  - 아니면 여기서 25분·50분을 시작한다. 시간이 다 되거나 「끝내기」·탭 닫기·이 훅을 쓰는 화면을 떠나면 끝낸다
//  - record=false(마을 회원이 아님)면 기록 요청 없이 타이머만 돈다 — 기록 API가 마을 회원만 받는다

import { useCallback, useEffect, useRef, useState } from "react";
import { FOCUS_NOW, clearFocusNow, focusLeft, readFocusNow, writeFocusNow, type FocusNow } from "@/lib/space/focusNow";

function focusLog(what: "start" | "end", minutes?: number) {
  return fetch("/api/space/focus", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: what, minutes }) })
    .then((r) => r.ok).catch(() => false);
}

/** 화면에 띄울 알림: 마침 | 기록 실패 */
export type FocusNote = "" | "done" | "fail";

export function useFocusTimer({ record = true }: { record?: boolean } = {}) {
  const [now, setNow] = useState<FocusNow | null>(null);
  const [at, setAt] = useState(0); // 화면에 쓰는 지금 시각(1초마다)
  const [note, setNote] = useState<FocusNote>("");
  const mine = useRef(false); // 이 탭이 기록 중인가
  const log = useRef(record); // 바뀐 값은 다음 시작·끝부터
  useEffect(() => { log.current = record; }, [record]);

  // 처음 읽기 + 다른 탭(마을)에서 시작·끝내면 따라간다
  useEffect(() => {
    const read = () => { const f = readFocusNow(); if (!mine.current) { setAt(Date.now()); setNow(f); } };
    read();
    const onStorage = (e: StorageEvent) => { if (e.key === FOCUS_NOW || e.key === null) read(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // 1초마다 남은 시간. 다 되면 끝낸다
  useEffect(() => {
    if (!now) return;
    const id = window.setInterval(() => {
      const t = Date.now();
      setAt(t);
      if (focusLeft(now, t) > 0) return;
      if (mine.current) { mine.current = false; if (log.current) void focusLog("end"); clearFocusNow("train"); setNote("done"); }
      setNow(null);
    }, 1000);
    return () => window.clearInterval(id);
  }, [now]);

  // 화면을 떠나면 여기서 시작한 집중은 그때까지만 센다(마을과 같다)
  useEffect(() => {
    const stop = () => { if (mine.current) { mine.current = false; if (log.current) void focusLog("end"); clearFocusNow("train"); } };
    window.addEventListener("pagehide", stop);
    return () => { window.removeEventListener("pagehide", stop); stop(); };
  }, []);

  async function start(minutes: 25 | 50) {
    setNote("");
    if (readFocusNow()) return; // 그 사이 마을에서 시작했다
    const f: FocusNow = { since: Date.now(), minutes, from: "train" };
    mine.current = true;
    writeFocusNow(f);
    setAt(f.since);
    setNow(f);
    if (log.current && !(await focusLog("start", minutes))) setNote("fail");
  }
  function stop() {
    if (!mine.current) return;
    mine.current = false;
    if (log.current) void focusLog("end");
    clearFocusNow("train");
    setNow(null);
    setNote("done");
  }

  const clearNote = useCallback(() => setNote(""), []);
  const left = now ? focusLeft(now, Math.max(at, now.since)) : 0;
  return { now, left, note, start, stop, clearNote };
}
