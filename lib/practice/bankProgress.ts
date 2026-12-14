"use client";

// 문제은행(PRAC-08) 진도. DB를 바꾸지 않으므로 회원별로 이 브라우저(localStorage)에만 둔다(자료실 3단계 문제와 같은 방식).
// ok = 객관식을 맞혔거나 읽기 문제를 「풀었어요」로 표시 · false = 정답을 먼저 봄

import { useSyncExternalStore } from "react";

const EVENT = "classflow:practice-bank";
const keyOf = (userId: string) => `classflow:practice-bank:${encodeURIComponent(userId)}`;
export type BankProgress = Record<string, { ok: boolean }>;

function parse(raw: string | null): BankProgress {
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: BankProgress = {};
    for (const [id, d] of Object.entries(v as Record<string, unknown>)) {
      if (d && typeof d === "object" && typeof (d as { ok?: unknown }).ok === "boolean") out[id] = { ok: (d as { ok: boolean }).ok };
    }
    return out;
  } catch { return {}; }
}

const cache = new Map<string, { raw: string | null; value: BankProgress }>();
const EMPTY: BankProgress = {};

function read(userId: string): BankProgress {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(keyOf(userId)); } catch { /* 개인 정보 모드 등 */ }
  const hit = cache.get(userId);
  if (hit && hit.raw === raw) return hit.value;
  const value = parse(raw);
  cache.set(userId, { raw, value });
  return value;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

export const useBankProgress = (userId: string): BankProgress => useSyncExternalStore(subscribe, () => read(userId), () => EMPTY);

/** 처음 기록만 남긴다(정답을 먼저 봤으면 나중에 맞혀도 「정답 봄」). 읽기 문제의 「풀었어요」는 다시 누르면 지운다 */
export function markBank(userId: string, id: string, ok: boolean, toggle = false) {
  try {
    const now = parse(window.localStorage.getItem(keyOf(userId)));
    if (now[id] && !toggle) return;
    if (now[id] && toggle) delete now[id]; else now[id] = { ok };
    window.localStorage.setItem(keyOf(userId), JSON.stringify(now));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* 저장 못 해도 계속 푼다 */ }
}

// 과목마다 마지막으로 연 문제(이어서 풀기)
const LAST_EVENT = "classflow:practice-bank-last";
const lastKey = (userId: string) => `classflow:practice-bank-last:${encodeURIComponent(userId)}`;
const lastCache = new Map<string, { raw: string | null; value: Record<string, string> }>();
const NO_LAST: Record<string, string> = {};

function readLast(userId: string): Record<string, string> {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(lastKey(userId)); } catch { /* 개인 정보 모드 등 */ }
  const hit = lastCache.get(userId);
  if (hit && hit.raw === raw) return hit.value;
  let value: Record<string, string> = {};
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    if (v && typeof v === "object" && !Array.isArray(v)) value = Object.fromEntries(Object.entries(v).filter(([, id]) => typeof id === "string")) as Record<string, string>;
  } catch { /* 깨진 값은 버린다 */ }
  lastCache.set(userId, { raw, value });
  return value;
}

function subscribeLast(onChange: () => void) {
  window.addEventListener(LAST_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(LAST_EVENT, onChange); window.removeEventListener("storage", onChange); };
}

export const useBankLast = (userId: string) => useSyncExternalStore(subscribeLast, () => readLast(userId), () => NO_LAST);

export function setBankLast(userId: string, subject: string, id: string) {
  try {
    const now = { ...readLast(userId), [subject]: id };
    window.localStorage.setItem(lastKey(userId), JSON.stringify(now));
    window.dispatchEvent(new Event(LAST_EVENT));
  } catch { /* 저장 못 해도 계속 푼다 */ }
}
