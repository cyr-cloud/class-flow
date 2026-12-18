"use client";

// 강의별 문제 묶음 첫 화면(PRAC-41, 2026-12-18 사용자 「저렇게 배움오솔길을 연결해두면 어디서부터 어디까지가 해당 범위인지를 모르지않나?」
// → 카드 「묶음 첫 화면에 범위 표시」). 웹교안 카드를 누르면 바로 문제로 가지 않고 이 강의의 범위(단원·문제 수·내 진도)를 먼저 보여 준다.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { bankPath, theoryPath } from "@/lib/practice/tree";
import { setQuery } from "@/lib/practice/setsModel";
import { theoryKey, useTheoryRead } from "@/lib/practice/theoryRead";
import { useBankLast, useBankProgress } from "@/lib/practice/bankProgress";
import { setResumeHref, type SetRow, type SetTheoryRow } from "./SetResume";

const subscribeReady = () => () => {};

interface Props {
  setId: string; title: string; label?: string; userId: string;
  items: SetRow[]; theory: SetTheoryRow[];
  subjects: { id: string; name: string; total: number }[];
}

export default function SetOverview({ setId, title, label, userId, items, theory, subjects }: Props) {
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const done = useBankProgress(userId);
  const read = useTheoryRead(userId);
  const lasts = useBankLast(userId);
  const q = setQuery(setId);
  const solved = (ids: string[]) => ids.filter((id) => done[id]?.ok).length;
  const resume = ready ? setResumeHref(setId, items, theory, done, read, lasts) : null;
  const allDone = ready && items.every((x) => done[x.id]?.ok);
  // 과목 → 단원 순서(묶음 파일 순서 그대로)
  const groups = subjects.map((s) => {
    const mine = items.filter((x) => x.subject === s.id);
    const units: { name: string; ids: string[] }[] = [];
    for (const x of mine) {
      const u = units.find((v) => v.name === x.unit);
      if (u) u.ids.push(x.id); else units.push({ name: x.unit, ids: [x.id] });
    }
    return { ...s, count: mine.length, units };
  });
  const unitCount = groups.reduce((n, g) => n + g.units.length, 0);
  const total = items.length;
  const doneAll = ready ? solved(items.map((x) => x.id)) : 0;
  return (
    <main className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
      <Link href="/practice" className="text-xs text-mute hover:text-mocha">배움 오솔길</Link>
      {label && <p className="eyebrow mt-4 text-mocha-deep">{label}</p>}
      <h1 className="mt-1 text-2xl font-bold leading-snug text-ink">{title}</h1>
      <p className="mt-2 text-sm text-ink-soft">
        이 강의에서 복습할 범위는 아래 <b className="text-ink">{unitCount}단원 {total}문제</b>예요. 단원마다 이론 정리를 먼저 읽고 문제를 풀어요.
      </p>

      <section className="mt-5 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-paper p-4">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-mute">내 진도</p>
          <p className="text-lg font-bold tabular-nums text-ink">{doneAll} / {total}</p>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gardenia" aria-hidden>
            <div className="h-full rounded-full bg-tendril" style={{ width: `${total ? (doneAll / total) * 100 : 0}%` }} />
          </div>
        </div>
        {resume
          ? <Link href={resume} className="rounded-full bg-mocha px-5 py-2.5 text-sm font-bold text-white hover:bg-mocha-deep">{doneAll ? "이어서 풀기" : "처음부터 시작하기"} →</Link>
          : allDone ? <span className="rounded-full bg-mocha-tint px-4 py-2 text-sm font-bold text-mocha-deep">이 범위를 다 풀었어요</span> : null}
      </section>

      {groups.map((g) => (
        <section key={g.id} className="mt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
            <h2 className="text-base font-bold text-ink">{g.name}</h2>
            <p className="text-xs text-mute">
              {g.count < g.total ? `과목 전체 ${g.total}문제 중 이 범위 ${g.count}문제` : `과목 전체 ${g.total}문제`}
              {" · "}<Link href={bankPath(g.id)} className="text-mocha-deep underline underline-offset-2 hover:text-ink">과목 전체 보기</Link>
            </p>
          </div>
          <ol className="mt-2 divide-y divide-line rounded-2xl border border-line bg-paper">
            {g.units.map((u) => {
              const t = theory.find((x) => x.subject === g.id && x.unit === u.name);
              const n = ready ? solved(u.ids) : 0;
              const first = u.ids.find((id) => !done[id]?.ok) ?? u.ids[0];
              return (
                <li key={u.name} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{u.name}</p>
                    <p className="text-xs tabular-nums text-mute">
                      {u.ids.length}문제 · 푼 문제 {n}{t ? (ready && read.has(theoryKey(g.id, t.n)) ? " · 이론 읽음" : " · 이론 정리 있음") : ""}
                    </p>
                  </div>
                  {t && <Link href={theoryPath(g.id, t.n) + q} className="rounded-full border border-line px-3 py-1.5 text-xs text-ink-soft hover:border-mocha hover:text-mocha-deep">이론 읽기</Link>}
                  <Link href={bankPath(g.id, first) + q} className="rounded-full border border-line px-3 py-1.5 text-xs font-bold text-ink hover:border-mocha hover:text-mocha-deep">문제 풀기</Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <p className="mt-6 text-xs text-mute">푼 기록과 발자국은 과목과 함께 쌓여요. 과목 화면에서 푼 문제도 여기에 표시돼요.</p>
    </main>
  );
}
