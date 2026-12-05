"use client";
import { useCallback, useSyncExternalStore } from "react";
import { emptyLive, liveClient } from "@/lib/live/client";
const serverSnapshot = () => emptyLive;
// compact: 강사 화면 머리말 한쪽의 작은 점 표시(2026-12-05 사용자 「레이아웃 직관적이지 않은 것 고쳐」 — 한 줄을 통째로 쓰지 않게)
export default function LiveStatus({ sessionId, compact = false }: { sessionId: string; compact?: boolean }) {
  const subscribe = useCallback((l: () => void) => liveClient(sessionId).subscribe(l), [sessionId]);
  const snapshot = useCallback(() => liveClient(sessionId).snapshot(), [sessionId]);
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  if (compact) {
    const ok = state.status === "실시간 연결됨" && !state.error;
    const label = ok ? "연결됨" : state.status;
    return <span role="status" title={`${state.status}${state.error ? ` · ${state.error}` : ""}`}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${ok ? "text-tendril-deep" : "bg-rosetan/10 text-rosetan-deep"}`}>
      <span aria-hidden className={`h-2 w-2 rounded-full ${ok ? "bg-tendril" : "animate-pulse bg-rosetan"}`} />
      {label}{state.error && ` · ${state.error}`}
    </span>;
  }
  return <p role="status" className="mb-4 text-sm text-ink-soft">{state.status}{state.error && ` · ${state.error}`}</p>;
}
