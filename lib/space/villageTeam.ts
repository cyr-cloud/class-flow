"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { TeamDuel } from "./teamDuel";

export type TeamChange =
  | { action: "leave" }
  | { action: "invite"; target: string }
  | { action: "accept" | "decline" | "cancel"; id: string };

export interface TeamInvite { id: string; name: string; team?: string | null }
export interface TeamState {
  team: { name: string; mineLeader: boolean; members: { name: string; leader: boolean; me: boolean }[] } | null;
  incoming: TeamInvite[];
  outgoing: TeamInvite[];
}

async function requestTeam(payload: TeamChange | { action: "state" }): Promise<{ state: TeamState; duel: TeamDuel | null }> {
  const response = await fetch("/api/space/team", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.state) throw Error(result?.message ?? "팀을 불러오지 못했어요.");
  return { state: result.state, duel: result.duel ?? null };
}

export function useVillageTeam(connected: boolean) {
  const [state, setState] = useState<TeamState | null>(null);
  // 우리 팀에 걸려 있는 팀 퀴즈 대결(GAME-206). 팀을 읽을 때 같이 온다
  const [duel, setDuel] = useState<TeamDuel | null>(null);
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const reading = useRef(false);
  const changing = useRef(false);
  const version = useRef(0);

  const refresh = useCallback(async () => {
    if (!connected || reading.current || changing.current) return;
    reading.current = true;
    const requested = version.current;
    try {
      const next = await requestTeam({ action: "state" });
      if (requested !== version.current) return;
      setState(next.state);
      setDuel(next.duel);
      setLoadError("");
    } catch (error) {
      if (requested === version.current) setLoadError(error instanceof Error ? error.message : "팀을 불러오지 못했어요.");
    } finally {
      reading.current = false;
    }
  }, [connected]);

  useEffect(() => {
    if (!connected) return;
    function visibleRefresh() {
      if (document.visibilityState === "visible") void refresh();
    }
    visibleRefresh();
    const timer = window.setInterval(visibleRefresh, 8000);
    document.addEventListener("visibilitychange", visibleRefresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", visibleRefresh);
    };
  }, [connected, refresh]);

  const change = useCallback(async (payload: TeamChange) => {
    if (changing.current) return;
    changing.current = true;
    version.current++;
    setBusy(true);
    try {
      setState((await requestTeam(payload)).state);
      setLoadError("");
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }, []);

  return { state, duel, busy, loadError, refresh, change };
}
