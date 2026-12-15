"use client";

// 단원 이론 쪽 「읽음」 표시(PRAC-19). 채점·발자국과 상관없는 표시라 DB를 쓰지 않고 회원별로 이 브라우저에만 둔다.

import { useSyncExternalStore } from "react";

const EVENT = "classflow:practice-theory";
const keyOf = (userId: string) => `classflow:practice-theory:${encodeURIComponent(userId)}`;
const cache = new Map<string, { raw: string | null; value: ReadonlySet<string> }>();
const EMPTY: ReadonlySet<string> = new Set();

function read(userId: string): ReadonlySet<string> {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(keyOf(userId)); } catch { /* 개인 정보 모드 등 */ }
  const hit = cache.get(userId);
  if (hit && hit.raw === raw) return hit.value;
  let value: ReadonlySet<string> = EMPTY;
  try {
    const v: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(v)) value = new Set(v.filter((x): x is string => typeof x === "string"));
  } catch { /* 깨진 값은 비운다 */ }
  cache.set(userId, { raw, value });
  return value;
}

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => { window.removeEventListener(EVENT, onChange); window.removeEventListener("storage", onChange); };
}

/** 읽은 이론 쪽 키 모음. 키 = `과목:단원번호` */
export function useTheoryRead(userId: string): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => read(userId), () => EMPTY);
}

export const theoryKey = (subject: string, n: number) => `${subject}:${n}`;

export function markTheoryRead(userId: string, key: string) {
  try {
    const now = read(userId);
    if (now.has(key)) return;
    window.localStorage.setItem(keyOf(userId), JSON.stringify([...now, key]));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* 저장 못 해도 읽을 수 있다 */ }
}
