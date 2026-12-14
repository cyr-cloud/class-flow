"use client";

// 문제 풀이 탭(PRAC-01) 문제 화면 왼쪽 목차. 훈련장(components/space/TrainRoom.tsx)처럼 장마다 접고 펼치고, 단계 점으로 진도를 보여 준다.
// 2026-12-14 사용자 「기존 훈련장처럼 사이드바에 안 보이네?」. 좁은 화면에서는 「문제 목차」 버튼으로 서랍을 연다

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { practiceCategory, practicePath, type PracticeCategoryId, type PracticeSource, type StageDone } from "@/lib/practice/categories";
import { StageDots, useDone } from "@/components/practice/PracticeBrowse";
import { NavHead, UnitSummary } from "@/components/practice/BankNav";
import { RewardLeft } from "@/components/practice/BankFootprints";

export interface PracticeNavItem { id: string; title: string; source: PracticeSource; chapter?: string | null; locked: boolean }

interface Props {
  category: PracticeCategoryId;
  items: PracticeNavItem[];
  current: string;
  userId: string;
  trainDone: Record<string, StageDone[]>;
  /** 문제마다 남은 발자국 / 전체(PRAC-18) */
  rewards?: Record<string, { left: number; total: number } | null>;
}

export default function PracticeNav({ category, items, current, userId, trainDone, rewards = {} }: Props) {
  const doneOf = useDone(userId, trainDone);
  const active = useRef<HTMLAnchorElement>(null);
  const groups = useMemo(() => {
    const out: { name: string; items: PracticeNavItem[] }[] = [];
    for (const x of items) {
      const name = x.source === "train" ? `훈련장 · ${x.chapter || "훈련 문제"}` : "실습";
      if (out.at(-1)?.name !== name) out.push({ name, items: [] });
      out.at(-1)!.items.push(x);
    }
    return out;
  }, [items]);
  // 고른 문제가 목차 안에서 보이도록 처음 한 번 스크롤한다
  useEffect(() => { active.current?.scrollIntoView({ block: "center" }); }, [current]);

  const [drawer, setDrawer] = useState(false);
  const list = (onPick?: () => void) => (
    <>
      <NavHead groupName="코딩 / 파이썬 기초" subjectName={practiceCategory(category).name} solved={items.filter((x) => doneOf(x).length === 3).length} total={items.length} />
      {groups.map((g) => (
        <details key={g.name} open={g.items.some((x) => x.id === current) || undefined} className="group/unit mb-1">
          <UnitSummary name={g.name} solved={g.items.filter((x) => doneOf(x).length === 3).length} total={g.items.length} />
          <ol className="mb-2 ml-4 space-y-0.5 border-l-2 border-line pl-2">
            {g.items.map((x, i) => (
              <li key={x.id}>
                {x.locked ? (
                  <span className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] text-mute"><span className="truncate">{i + 1}. {x.title} (잠김)</span></span>
                ) : (
                  <Link ref={x.id === current && !onPick ? active : undefined} href={practicePath(category, x.id)} onClick={onPick} aria-current={x.id === current ? "page" : undefined}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] ${x.id === current ? "bg-mocha-tint font-bold text-ink" : "text-ink-soft hover:bg-cream hover:text-ink"}`}>
                    <span className="truncate"><span className="tabular-nums text-mute">{i + 1}.</span> {x.title}</span>
                    <span className="flex shrink-0 items-center gap-1.5"><RewardLeft v={rewards[x.id]} /><StageDots done={doneOf(x)} /></span>
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </details>
      ))}
    </>
  );
  return (
    <>
      <nav aria-label="문제 목차" className="hidden max-h-[calc(100dvh-10.5rem)] overflow-auto rounded-2xl border border-line bg-paper p-2 lg:sticky lg:top-30 lg:mt-6 lg:block">
        {list()}
      </nav>
      <button type="button" onClick={() => setDrawer(true)} aria-haspopup="dialog"
        className="fixed bottom-5 right-5 z-40 rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white shadow-lg lg:hidden">문제 목차</button>
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="문제 목차">
          <button type="button" aria-label="목차 닫기" className="absolute inset-0 bg-ink/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[85%] max-w-xs flex-col bg-paper shadow-xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <b className="text-sm">문제 목차</b>
              <button type="button" onClick={() => setDrawer(false)} className="text-sm text-mute hover:text-ink">닫기</button>
            </div>
            <div className="flex-1 overflow-auto p-2">{list(() => setDrawer(false))}</div>
          </div>
        </div>
      )}
    </>
  );
}
