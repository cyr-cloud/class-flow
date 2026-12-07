"use client";

// 내 수업 목록을 과정 → 차시 → 수업으로 묶는 공통 부품(CLS-63 내 강의실 · CLS-64 결과물 게시판).
// 수업마다 /api/live/<코드>/mine 으로 내 기록·과정·차시·실습 목록을 받아 온다.

import { useEffect, useMemo, useState } from "react";
import type { ClassPlace, MineSummary } from "./mine";

export type Loaded = { status: "loading" } | { status: "ok"; mine: MineSummary } | { status: "gone" } | { status: "error" };
type ClassRef = { code: string; responderIds: string[] };

export async function loadMine(c: ClassRef): Promise<Loaded> {
  try {
    const res = await fetch(`/api/live/${encodeURIComponent(c.code)}/mine`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: c.responderIds }),
      cache: "no-store",
    });
    if (res.status === 404) return { status: "gone" };
    if (!res.ok) return { status: "error" };
    return { status: "ok", mine: await res.json() as MineSummary };
  } catch { return { status: "error" }; }
}

/** 보여 줄 수업마다 한 번씩 받아 온다. 이미 받은 수업은 다시 부르지 않는다 */
export function useMines(shown: ClassRef[]) {
  const [loaded, setLoaded] = useState<Record<string, Loaded>>({});
  const wanted = shown.map((c) => `${c.code}:${c.responderIds.join(",")}`).join("|");
  useEffect(() => {
    let alive = true;
    for (const c of shown) {
      if (loaded[c.code]) continue;
      void loadMine(c).then((l) => { if (alive) setLoaded((prev) => ({ ...prev, [c.code]: l })); });
    }
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted]);
  return { loaded, ready: shown.every((c) => loaded[c.code]) };
}

export type Group<T> = { key: string; place: ClassPlace | null; items: T[] };
export const placeOf = (l: Loaded | undefined) => (l?.status === "ok" ? l.mine.place ?? null : null);

/** 과정 → 차시 → 수업. 과정은 목록 순서(최근 참여), 과정 안은 차시 날짜가 늦은 순서. 과정에 안 붙은 수업은 맨 뒤 */
export function groupByCourse<T extends { code: string }>(list: T[], loaded: Record<string, Loaded>): Group<T>[] {
  const groups = new Map<string, Group<T>>();
  for (const c of list) {
    // 샘플 수업(체험)은 내 강의실에 보이지 않는다(CLS-68) — 같은 샘플이 코드만 달리 여러 줄 쌓였다
    const l = loaded[c.code];
    if (l?.status === "ok" && l.mine.sample) continue;
    const place = placeOf(l);
    const key = place ? `course:${place.courseSlug}` : "other";
    const g = groups.get(key) ?? { key, place, items: [] };
    g.items.push(c);
    groups.set(key, g);
  }
  const out = [...groups.values()];
  for (const g of out) if (g.place) g.items.sort((a, b) => (placeOf(loaded[b.code])?.day ?? "").localeCompare(placeOf(loaded[a.code])?.day ?? ""));
  return [...out.filter((g) => g.place), ...out.filter((g) => !g.place)];
}

export function useGroups<T extends { code: string }>(list: T[], loaded: Record<string, Loaded>) {
  return useMemo(() => groupByCourse(list, loaded), [list, loaded]);
}

export const dayText = (day: string) => {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? day : `${m}.${d} (${"일월화수목금토"[dt.getDay()]})`;
};
