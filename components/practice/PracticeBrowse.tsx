"use client";

// 문제 풀이 탭(PRAC-01, 2026-12-13) — 카테고리 목록과 카테고리 안 문제 목록.
// 사용자 「지금 파이썬 훈련소처럼 빈칸 채우기 → 한 문장 채우기 → 전체 문장 채우기 형태로 다 묶어주는 게 좋을 것 같아」
// 문제마다 1·2·3단계 표시: 초록 = 맞힘 · 회색 = 정답을 봄 · 빈 칸 = 아직.

import Link from "next/link";
import { useMemo } from "react";
import { PRACTICE_CATEGORIES, practiceCategory, practicePath, type PracticeCategoryId, type PracticeItem, type PracticeStage, type StageDone } from "@/lib/practice/categories";
import { usePracticeProgress } from "@/lib/practice/progress";

export type BrowseItem = Pick<PracticeItem, "id" | "source" | "category" | "chapter" | "title" | "locked">;

export function useDone(userId: string, trainDone: Record<string, StageDone[]>) {
  const local = usePracticeProgress(userId);
  return (item: Pick<PracticeItem, "id" | "source">): StageDone[] => (item.source === "train" ? trainDone[item.id] : local[item.id]) ?? [];
}

export function StageDots({ done }: { done: StageDone[] }) {
  const n = done.length;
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
      <p className="eyebrow text-mocha-deep">문제 풀이 · 파이썬</p>
      <h1 className="mt-1 text-2xl font-bold">🧩 파이썬 문제 풀이</h1>
      <p className="mt-1 text-sm text-ink-soft">모든 문제를 빈칸 채우기 → 한 줄 쓰기 → 코드 전부 쓰기 세 단계로 풀어요. 코드는 이 브라우저 안에서만 실행돼요.</p>
      <p className="mt-1 text-xs text-mute">
        {trainOpen ? "🗡️ 표시는 마을 훈련장 문제예요(맞히면 발자국 🐾). 📘 표시는 자료실 실습 문제예요(발자국 없음, 진도는 이 브라우저에 저장)." : "📘 자료실 실습 문제예요(발자국 없음, 진도는 이 브라우저에 저장). 마을에 들어갈 수 있으면 훈련장 문제도 함께 보여요."}
      </p>
    </div>
  );
}

export function PracticeHome({ items, userId, trainDone, trainOpen }: { items: BrowseItem[]; userId: string; trainDone: Record<string, StageDone[]>; trainOpen: boolean }) {
  const doneOf = useDone(userId, trainDone);
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Intro trainOpen={trainOpen} />
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {PRACTICE_CATEGORIES.map((c) => {
          const list = items.filter((x) => x.category === c.id);
          const solved = list.filter((x) => doneOf(x).length === 3).length;
          const train = list.filter((x) => x.source === "train").length;
          const pct = list.length ? Math.round((solved / list.length) * 100) : 0;
          return (
            <li key={c.id}>
              <Link href={practicePath(c.id)} aria-disabled={c.locked || undefined}
                className="block rounded-2xl border border-line bg-paper p-5 transition-colors hover:border-mocha focus-visible:outline-2 focus-visible:outline-mocha">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold">{c.locked ? "🔒 " : ""}{c.name}</h2>
                    <p className="mt-0.5 text-xs text-mute">{c.blurb}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-cream px-3 py-1 text-sm font-semibold tabular-nums">{solved}/{list.length}</span>
                </div>
                <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-gardenia" aria-hidden>
                  <div className="h-full rounded-full bg-tendril" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-2 text-xs text-ink-soft">{train ? `🗡️ 훈련장 ${train} · ` : ""}📘 자료실 {list.length - train}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}

export function PracticeList({ category, items, userId, trainDone, trainOpen }: { category: PracticeCategoryId; items: BrowseItem[]; userId: string; trainDone: Record<string, StageDone[]>; trainOpen: boolean }) {
  const doneOf = useDone(userId, trainDone);
  const c = practiceCategory(category);
  const groups = useMemo(() => {
    const out: { name: string; items: BrowseItem[] }[] = [];
    for (const x of items) {
      const name = x.source === "train" ? `🗡️ 훈련장 · ${x.chapter || "훈련 문제"}` : "📘 자료실 실습";
      if (out.at(-1)?.name !== name) out.push({ name, items: [] });
      out.at(-1)!.items.push(x);
    }
    return out;
  }, [items]);
  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
      <Link href="/practice" className="text-sm text-mute hover:text-mocha">← 카테고리</Link>
      <h1 className="mt-1 text-2xl font-bold">{c.name}</h1>
      <p className="mt-1 text-sm text-ink-soft">{c.blurb} · 끝까지 푼 문제 {items.filter((x) => doneOf(x).length === 3).length}/{items.length}</p>
      {!trainOpen && <p className="mt-1 text-xs text-mute">자료실 실습 문제만 보여요. 마을에 들어갈 수 있으면 훈련장 문제도 함께 보여요.</p>}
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
                    <span className="min-w-0 truncate"><span className="tabular-nums text-mute">{i + 1}.</span> {x.locked ? "🔒 " : ""}{x.title}</span>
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
