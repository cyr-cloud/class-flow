"use client";

// 문제 풀이 탭(PRAC-01, 2026-12-13) — 카테고리 목록과 카테고리 안 문제 목록.
// 사용자 「지금 파이썬 훈련소처럼 빈칸 채우기 → 한 문장 채우기 → 전체 문장 채우기 형태로 다 묶어주는 게 좋을 것 같아」
// 문제마다 1·2·3단계 표시: 초록 = 맞힘 · 회색 = 정답을 봄 · 빈 칸 = 아직.

import Link from "next/link";
import { useMemo } from "react";
import { PRACTICE_CATEGORIES, practiceCategory, practicePath, type PracticeCategoryId, type PracticeItem, type PracticeStage, type StageDone } from "@/lib/practice/categories";
import { HomeTrail, TrailMini, type BankTrailUnit } from "./Trail";
import { mergeDone, usePracticeProgress, usePracticeLast, useTrainLive } from "@/lib/practice/progress";
import { bankPath, CERT_EXAMS, PRACTICE_GROUPS, PRACTICE_SUBJECTS, type BankTheoryRef } from "@/lib/practice/tree";
import { useBankProgress } from "@/lib/practice/bankProgress";

export type BrowseItem = Pick<PracticeItem, "id" | "source" | "category" | "chapter" | "title" | "locked">;

const NOT_DONE: StageDone[] = [];
const FIX_DONE: StageDone[][] = [false, true].map((revealed) => ([1, 2, 3] as PracticeStage[]).map((stage) => ({ stage, revealed })));

export function useDone(userId: string, trainDone: Record<string, StageDone[]>) {
  const local = usePracticeProgress(userId);
  const live = useTrainLive();
  const bank = useBankProgress(userId);
  // 코드 고치기(fix, PRAC-48)는 단계가 하나다. 풀었으면 세 칸을 모두 채운 것으로 돌려줘 「끝까지 푼 문제」 수와 오솔길 칸이 다른 문제와 같은 식으로 세어진다
  return (item: Pick<PracticeItem, "id" | "source">): StageDone[] => {
    if (item.source === "fix") { const b = bank[item.id]; return b ? FIX_DONE[b.ok ? 0 : 1] : NOT_DONE; }
    return (item.source === "train" ? mergeDone(trainDone[item.id], live[item.id]) : local[item.id]) ?? [];
  };
}

/** single = 단계가 하나뿐인 문제(코드 고치기): 점 하나만 그린다 */
export function StageDots({ done, single = false }: { done: StageDone[]; single?: boolean }) {
  const n = done.length;
  if (single) {
    const d = done[0];
    return <span aria-label={d ? (d.revealed ? "정답을 봤어요" : "풀었어요") : "아직 안 풀었어요"} className="flex shrink-0"><i className={`block h-2 w-2 rounded-full ${d ? (d.revealed ? "bg-line-strong" : "bg-tendril") : "bg-gardenia"}`} /></span>;
  }
  return (
    <span aria-label={n ? `${n}단계까지 풀었어요` : "아직 안 풀었어요"} className="flex shrink-0 gap-0.5">
      {([1, 2, 3] as PracticeStage[]).map((s) => {
        const d = done.find((x) => x.stage === s);
        return <i key={s} className={`block h-2 w-2 rounded-full ${d ? (d.revealed ? "bg-line-strong" : "bg-tendril") : "bg-gardenia"}`} />;
      })}
    </span>
  );
}

function Intro({ trainOpen }: { trainOpen: boolean }) {
  return (
    <div>
      <p className="eyebrow text-mocha-deep">배움 오솔길</p>
      <h1 className="mt-1 text-2xl font-bold">배움 오솔길</h1>
      <p className="mt-1 text-sm font-semibold text-mocha-deep">읽고, 풀고, 한 걸음씩</p>
      <p className="mt-1 text-sm text-ink-soft">분야와 과목을 골라 단원마다 이론을 읽고 문제를 풀어요. 코드 문제는 빈칸 채우기 → 한 줄 쓰기 → 전부 쓰기 세 단계로 나아가요. 세 단계로 바꾸는 중인 과목은 「준비 중」이에요.</p>
      <p className="mt-1 text-xs text-mute">
        {trainOpen ? "배움 오솔길 문제는 모두 진도가 계정에 저장되고, 마을 회원은 맞힐 때마다 발자국을 받아요(고르기와 빈칸 1개, 코드 단계 2개, 4개, 8개)." : "진도는 계정에 저장돼요. 마을 회원이 되면 맞힐 때마다 발자국을 받아요. 훈련장 문제는 공개를 준비 중이에요."}
      </p>
    </div>
  );
}

export function PracticeHome({ items, userId, trainDone, trainOpen, bankIds, bankUnits = {}, bankTheory = {}, mistakes, rewards = {} }: { items: BrowseItem[]; userId: string; trainDone: Record<string, StageDone[]>; trainOpen: boolean; bankIds: Record<string, string[]>; bankUnits?: Record<string, BankTrailUnit[]>; bankTheory?: Record<string, BankTheoryRef[]>; mistakes: number | null; rewards?: Record<string, { left: number; total: number }> }) {
  const doneOf = useDone(userId, trainDone);
  const bank = useBankProgress(userId);
  // 「이어서 풀기」(2026-12-14): 마지막으로 연 문제. 처음이면 버튼을 숨긴다
  const last = usePracticeLast(userId).all;
  const lastItem = last && items.find((x) => x.id === last.id && !x.locked);
  return (
    <>
    {/* 맨 위 오솔길(PRAC-21): 마지막으로 걸은 소과목 하나 */}
    <HomeTrail userId={userId} items={items} trainDone={trainDone} bankUnits={bankUnits} bankTheory={bankTheory} />
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Intro trainOpen={trainOpen} />
      {/* 오답 노트(PRAC-17): 다시 풀 문제 수. DB 함수가 없으면(운영 적용 전) 숨긴다 */}
      {mistakes !== null && (
        <Link href="/practice/notes"
          className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-paper px-5 py-3 transition-colors hover:border-mocha focus-visible:outline-2 focus-visible:outline-mocha">
          <span><b className="text-ink">오답 노트</b> <span className="text-sm text-mute">({mistakes})</span></span>
          <span className="text-sm text-ink-soft">{mistakes ? `다시 풀 문제 ${mistakes}개 →` : '틀린 문제가 여기 모여요 →'}</span>
        </Link>
      )}
      {lastItem && (
        <Link href={practicePath(lastItem.category, lastItem.id)}
          className="mt-5 flex items-center justify-between gap-3 rounded-2xl bg-ink px-5 py-4 text-white hover:bg-mocha-deep focus-visible:outline-2 focus-visible:outline-mocha">
          <span className="min-w-0">
            <span className="block text-xs text-white/70">이어서 풀기: {practiceCategory(lastItem.category).name}</span>
            <span className="block truncate font-bold">{lastItem.title}</span>
          </span>
          <span className="shrink-0 text-sm font-bold">계속 →</span>
        </Link>
      )}
      {/* 대분류 > 과목 위계(2026-12-14 사용자 「뭐가 대주제고 소주제인지 전혀 눈에 안 들어와」): 대분류는 굵은 큰 제목과 굵은 구분선,
          과목은 카드(이름이 한 단계 작은 굵은 제목), 진도는 작은 보조 글. 열린 과목을 위에, 준비 중 과목은 한 줄로 모아 아래에 둔다 */}
      {PRACTICE_GROUPS.map((g) => {
        const subs = PRACTICE_SUBJECTS.filter((s) => s.group === g.id && !(s.draft && !bankIds[s.id]?.length));
        const isOpen = (s: (typeof subs)[number]) => s.kind === "python" || (s.kind === "bank" && !!bankIds[s.id]?.length);
        const open = subs.filter(isOpen);
        const soon = subs.filter((s) => !isOpen(s));
        return (
          <section key={g.id} className="mt-10 border-t-2 border-line-strong pt-5" aria-labelledby={`group-${g.id}`}>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 id={`group-${g.id}`} className="text-2xl font-bold text-ink">{g.name}</h2>
              <p className="text-sm text-ink-soft">{g.blurb}</p>
              <span className="ml-auto text-xs text-mute">열린 과목 {open.length}개</span>
            </div>
            {open.length > 0 ? (
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {open.map((s) => {
                  if (s.kind === "python") {
                    return (
                      <li key={s.id} className="rounded-2xl border border-line bg-paper p-5 sm:col-span-2 lg:col-span-3">
                        <h3 className="text-lg font-bold text-ink">{s.name}</h3>
                        <p className="mt-0.5 text-xs text-mute">{s.blurb}</p>
                        <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {PRACTICE_CATEGORIES.map((c) => {
                            const list = items.filter((x) => x.category === c.id);
                            const solved = list.filter((x) => doneOf(x).length === 3).length;
                            return (
                              <li key={c.id}>
                                <Link href={practicePath(c.id)} aria-disabled={c.locked || undefined}
                                  className="block rounded-xl bg-cream px-4 py-3 transition-colors hover:bg-mocha-tint focus-visible:outline-2 focus-visible:outline-mocha">
                                  <span className="flex items-center justify-between gap-2">
                                    <span className="truncate text-sm font-semibold text-ink-soft">{c.name}{c.locked ? " (잠김)" : ""}</span>
                                    <span className="shrink-0 text-xs tabular-nums text-mute">진도 {solved}/{list.length}</span>
                                  </span>
                                  {rewards[`py:${c.id}`] && <span className="mt-1 block text-[11px] tabular-nums text-mute">발자국 {rewards[`py:${c.id}`].left}/{rewards[`py:${c.id}`].total} 남음</span>}
                                  <TrailMini fill={list.length ? list.reduce((n, x) => n + doneOf(x).length / 3, 0) / list.length : 0} className="mt-1" />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </li>
                    );
                  }
                  const ids = bankIds[s.id] ?? [];
                  const solved = ids.filter((id) => bank[id]?.ok).length;
                  return (
                    <li key={s.id}>
                      <Link href={bankPath(s.id)} className="flex h-full flex-col rounded-2xl border border-line bg-paper p-5 transition-colors hover:border-mocha focus-visible:outline-2 focus-visible:outline-mocha">
                        <span className="flex items-start justify-between gap-3">
                          <b className="text-lg leading-snug text-ink">{s.name}</b>
                          <span className="shrink-0 pt-1 text-xs tabular-nums text-mute">진도 {solved}/{ids.length}</span>
                        </span>
                        <span className="mt-1 block text-xs text-mute">{s.blurb}</span>
                        {rewards[s.id] && <span className="mt-2 block text-[11px] tabular-nums text-mute">발자국 {rewards[s.id].left}/{rewards[s.id].total} 남음</span>}
                        <span className="mt-auto block pt-3"><TrailMini fill={ids.length ? solved / ids.length : 0} /></span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-mute">아직 열린 과목이 없어요.</p>
            )}
            {soon.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-mute">
                <b className="mr-1 font-semibold text-ink-soft">준비 중</b>
                {soon.map((s) => <span key={s.id} className="rounded-full border border-dashed border-line-strong px-2.5 py-0.5">{s.name}</span>)}
              </div>
            )}
          </section>
        );
      })}
      <section className="mt-10 border-t-2 border-line-strong pt-5" aria-labelledby="cert-title">
        <h2 id="cert-title" className="text-2xl font-bold text-ink">자격증 기출 모음</h2>
        <p className="mt-1 text-sm text-ink-soft">시험별로 따로 모아요. 기출 원문은 싣지 않고, 유형을 따라 만든 자체 제작 문제와 수험생 기억으로 되살린 「복원 문제」만 출처를 붙여 넣어요.</p>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {CERT_EXAMS.map((e) => {
            const ids = bankIds[e.id] ?? [];
            if (!ids.length) return (
              <li key={e.id} className="rounded-xl border border-dashed border-line-strong bg-paper p-4 text-mute">
                <b className="text-sm text-ink-soft">{e.name}</b>
                <p className="mt-1 text-xs">{e.parts.join(", ")}</p>
                <p className="mt-2 text-xs font-semibold">준비 중</p>
              </li>
            );
            const solved = ids.filter((id) => bank[id]?.ok).length;
            return (
              <li key={e.id}>
                <Link href={bankPath(e.id)} className="block h-full rounded-xl border border-line bg-paper p-4 transition-colors hover:border-mocha focus-visible:outline-2 focus-visible:outline-mocha">
                  <span className="flex items-start justify-between gap-2">
                    <b className="text-sm">{e.name}</b>
                    <span className="shrink-0 rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold tabular-nums">{solved}/{ids.length}</span>
                  </span>
                  <span className="mt-1 block text-xs text-mute">{e.parts.join(", ")}</span>
                  <span className="mt-2 block text-xs text-ink-soft">자체 제작, 복원 문제(출처를 문제마다 표시)</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
    </>
  );
}

export function PracticeList({ category, items, userId, trainDone, trainOpen }: { category: PracticeCategoryId; items: BrowseItem[]; userId: string; trainDone: Record<string, StageDone[]>; trainOpen: boolean }) {
  const doneOf = useDone(userId, trainDone);
  const c = practiceCategory(category);
  const groups = useMemo(() => {
    const out: { name: string; items: BrowseItem[] }[] = [];
    for (const x of items) {
      const name = x.source !== "library" ? `훈련장: ${x.chapter || "훈련 문제"}` : "실습"; // 코드 고치기(fix)는 같은 장 묶음에 들어간다
      if (out.at(-1)?.name !== name) out.push({ name, items: [] });
      out.at(-1)!.items.push(x);
    }
    return out;
  }, [items]);
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Link href="/practice" className="text-sm text-mute hover:text-mocha">← 카테고리</Link>
      <h1 className="mt-1 text-2xl font-bold">{c.name}</h1>
      <p className="mt-1 text-sm text-ink-soft">{c.blurb}, 끝까지 푼 문제 {items.filter((x) => doneOf(x).length === 3).length}/{items.length}</p>
      {!trainOpen && <p className="mt-1 text-xs text-mute">자료실 실습 문제만 보여요. 훈련장 문제는 공개를 준비 중이에요.</p>}
      {items.length === 0 && <p className="mt-8 text-sm text-mute">아직 이 카테고리에 문제가 없어요.</p>}
      <div className="mt-5 space-y-5">
        {groups.map((g) => (
          <section key={g.name}>
            <h2 className="flex items-center justify-between text-sm font-bold text-ink-soft">
              <span>{g.name}</span>
              <span className="text-xs font-semibold tabular-nums text-mute">{g.items.filter((x) => doneOf(x).length === 3).length}/{g.items.length}</span>
            </h2>
            <ol className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {g.items.map((x, i) => (
                <li key={x.id}>
                  <Link href={practicePath(category, x.id)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3 py-2.5 text-sm hover:border-mocha focus-visible:outline-2 focus-visible:outline-mocha">
                    <span className="min-w-0 truncate"><span className="tabular-nums text-mute">{i + 1}.</span> {x.title}{x.locked ? " (잠김)" : ""}</span>
                    <StageDots done={doneOf(x)} />
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </main>
  );
}
