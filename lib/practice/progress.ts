"use client";

// 문제 풀이 탭(PRAC-01) 자료실 문제 진도. DB를 바꾸지 않으므로 회원별로 이 브라우저(localStorage)에만 둔다.
// 훈련장 문제 진도는 DB(train_progress)에 있고 여기서는 다루지 않는다.

import { useSyncExternalStore } from "react";
import type { PracticeStage, StageDone } from "./categories";

const EVENT = "classflow:practice-progress";
const keyOf = (userId: string) => `classflow:practice:${encodeURIComponent(userId)}`;
type Progress = Record<string, StageDone[]>;

function parse(raw: string | null): Progress {
  try {
    const v: unknown = JSON.parse(raw ?? "{}");
    if (!v || typeof v !== "object" || Array.isArray(v)) return {};
    const out: Progress = {};
    for (const [id, list] of Object.entries(v as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      out[id] = list.filter((d): d is StageDone => !!d && (d.stage === 1 || d.stage === 2 || d.stage === 3) && typeof d.revealed === "boolean");
    }
    return out;
  } catch { return {}; }
}

const cache = new Map<string, { raw: string | null; value: Progress }>();
const EMPTY: Progress = {};

function read(userId: string): Progress {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(keyOf(userId)); } catch { /* 개인 정보 모드 등 */ }
  const hit = cache.get(userId);
  if (hit && hit.raw === raw) return hit.value; // 같은 값이면 같은 객체(무한 렌더 방지)
  const value = parse(raw);
  cache.set(userId, { raw, value });
  return value;
}

function subscribe(onChange: () => void) {
  const on = () => onChange();
  window.addEventListener(EVENT, on);
  window.addEventListener("storage", on);
  return () => { window.removeEventListener(EVENT, on); window.removeEventListener("storage", on); };
}

export function usePracticeProgress(userId: string): Progress {
  return useSyncExternalStore(subscribe, () => read(userId), () => EMPTY);
}

/** 단계를 마쳤다고 적는다. 이미 적힌 단계는 바꾸지 않는다(훈련장 train_progress와 같은 규칙) */
export function markPracticeStage(userId: string, problemId: string, stage: PracticeStage, revealed: boolean) {
  try {
    const now = parse(window.localStorage.getItem(keyOf(userId))); // 다른 탭이 쓴 값 위에 얹는다
    const list = now[problemId] ?? [];
    const had = list.find((d) => d.stage === stage);
    if (had) return; // 훈련장처럼 처음 기록(맞힘/정답 봄)을 그대로 둔다
    now[problemId] = [...list.filter((d) => d.stage !== stage), { stage, revealed }].sort((a, b) => a.stage - b.stage);
    window.localStorage.setItem(keyOf(userId), JSON.stringify(now));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* 저장 못 해도 계속 푼다 */ }
}

// ── 훈련장 진도 즉시 반영(2026-12-14) ─────────────────────────────
// 훈련장 진도는 서버가 페이지와 함께 내려주므로, 이 탭에서 방금 푼 단계는 여기 얹어 목차 점이 새로고침 없이 바뀌게 한다.
let trainLive: Record<string, StageDone[]> = {};

function subscribeLive(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

export function useTrainLive(): Record<string, StageDone[]> {
  return useSyncExternalStore(subscribeLive, () => trainLive, () => EMPTY);
}

export function noteTrainStage(problemId: string, stage: PracticeStage, revealed: boolean) {
  const list = trainLive[problemId] ?? [];
  if (list.some((d) => d.stage === stage)) return;
  trainLive = { ...trainLive, [problemId]: [...list, { stage, revealed }].sort((a, b) => a.stage - b.stage) };
  window.dispatchEvent(new Event(EVENT));
}

/** 서버 진도와 이 탭에서 방금 푼 진도를 합친다 */
export function mergeDone(a: StageDone[] = [], b: StageDone[] = []): StageDone[] {
  if (!b.length) return a;
  const out = [...a];
  for (const d of b) if (!out.some((x) => x.stage === d.stage)) out.push(d);
  return out.sort((x, y) => x.stage - y.stage);
}

// ── 마지막으로 연 문제(2026-12-14 「바로 푼 문제부터 이어서」) ─────────────
const lastKey = (userId: string) => `classflow:practice-last:${encodeURIComponent(userId)}`;
export interface PracticeLast { all?: { category: string; id: string }; byCat: Record<string, string> }
const EMPTY_LAST: PracticeLast = { byCat: {} };
const lastCache = new Map<string, { raw: string | null; value: PracticeLast }>();

function readLast(userId: string): PracticeLast {
  let raw: string | null = null;
  try { raw = window.localStorage.getItem(lastKey(userId)); } catch { /* 무시 */ }
  const hit = lastCache.get(userId);
  if (hit && hit.raw === raw) return hit.value;
  let value = EMPTY_LAST;
  try {
    const v = JSON.parse(raw ?? "null") as PracticeLast | null;
    if (v && typeof v === "object" && v.byCat && typeof v.byCat === "object") value = { all: v.all, byCat: v.byCat };
  } catch { /* 무시 */ }
  lastCache.set(userId, { raw, value });
  return value;
}

export function usePracticeLast(userId: string): PracticeLast {
  return useSyncExternalStore(subscribe, () => readLast(userId), () => EMPTY_LAST);
}

export function rememberPractice(userId: string, category: string, id: string) {
  try {
    const now = readLast(userId);
    const next: PracticeLast = { all: { category, id }, byCat: { ...now.byCat, [category]: id } };
    window.localStorage.setItem(lastKey(userId), JSON.stringify(next));
    window.dispatchEvent(new Event(EVENT));
  } catch { /* 무시 */ }
}
