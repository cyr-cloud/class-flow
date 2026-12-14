"use client";

import { useCallback, useEffect, useRef, useState } from "react";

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

async function requestTeam(payload: TeamChange | { action: "state" }): Promise<TeamState> {
  const response = await fetch("/api/space/team", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.state) throw Error(result?.message ?? "팀을 불러오지 못했어요.");
  return result.state;
}

export function useVillageTeam(connected: boolean) {
  const [state, setState] = useState<TeamState | null>(null);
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
      setState(next);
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
      setState(await requestTeam(payload));
      setLoadError("");
    } finally {
      changing.current = false;
      setBusy(false);
    }
  }, []);

  return { state, busy, loadError, refresh, change };
}
