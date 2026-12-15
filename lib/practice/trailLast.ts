"use client";

// 마지막으로 걸은 소과목(PRAC-21). 첫 화면 맨 위 오솔길에 쓴다. 이 브라우저에만 둔다.
import { useSyncExternalStore } from "react";

export type TrailLast = { kind: "bank" | "py"; key: string } | null;
const EVENT = "classflow:practice-trail-last";
const keyOf = (userId: string) => `classflow:practice-trail-last:${encodeURIComponent(userId)}`;
const cache = new Map<string, { raw: string | null; value: TrailLast }>();

function read(userId: string): TrailLast {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(keyOf(userId)); } catch { /* 개인 정보 모드 등 */ }
  const hit = cache.get(userId);
  if (hit && hit.raw === raw) return hit.value;
  let value: TrailLast = null;
  try {
    const v = JSON.parse(raw ?? "null") as { kind?: unknown; key?: unknown } | null;
    if (v && (v.kind === "bank" || v.kind === "py") && typeof v.key === "string") value = { kind: v.kind, key: v.key };
  } catch { /* 깨진 값은 버린다 */ }
  cache.set(userId, { raw, value });
  return value;
}
function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}
export const useTrailLast = (userId: string): TrailLast => useSyncExternalStore(subscribe, () => read(userId), () => null);
export function rememberTrail(userId: string, kind: "bank" | "py", key: string) {
  try {
    const now = read(userId);
    if (now && now.kind === kind && now.key === key) return;
    window.localStorage.setItem(keyOf(userId), JSON.stringify({ kind, key }));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* 저장 못 해도 괜찮다 */ }
}
