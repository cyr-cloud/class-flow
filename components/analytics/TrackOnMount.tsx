"use client";
import { useEffect } from "react";
import { track, type StatEvent } from "@/lib/analytics";

/** 서버에서 끝난 일(예: 결과물 올리기 → ?posted=1)을 화면이 뜰 때 한 번 센다(STAT-01). 새로고침에 다시 세지 않게 주소의 표시는 지운다 */
export default function TrackOnMount({ event, clear }: { event: StatEvent; clear?: string }) {
  useEffect(() => {
    track(event);
    if (!clear) return;
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.has(clear)) { u.searchParams.delete(clear); window.history.replaceState(window.history.state, "", u.toString()); }
    } catch { /* 무시 */ }
  }, [event, clear]);
  return null;
}
