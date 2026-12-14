"use client";

// 문제 풀이 탭(PRAC-01) 문제 화면 왼쪽 목차. 훈련장(components/space/TrainRoom.tsx)처럼 장마다 접고 펼치고, 단계 점으로 진도를 보여 준다.
// 2026-12-14 사용자 「기존 훈련장처럼 사이드바에 안 보이네?」

import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { practicePath, type PracticeCategoryId, type PracticeSource, type StageDone } from "@/lib/practice/categories";
import { StageDots, useDone } from "@/components/practice/PracticeBrowse";

export interface PracticeNavItem { id: string; title: string; source: PracticeSource; chapter?: string | null; locked: boolean }

interface Props {
  category: PracticeCategoryId;
  items: PracticeNavItem[];
  current: string;
  userId: string;
  trainDone: Record<string, StageDone[]>;
}

export default function PracticeNav({ category, items, current, userId, trainDone }: Props) {
  const doneOf = useDone(userId, trainDone);
  const active = useRef<HTMLAnchorElement>(null);
  const groups = useMemo(() => {
    const out: { name: string; items: PracticeNavItem[] }[] = [];
    for (const x of items) {
      const name = x.source === "train" ? `🗡️ ${x.chapter || "훈련 문제"}` : "📘 자료실 실습";
      if (out.at(-1)?.name !== name) out.push({ name, items: [] });
      out.at(-1)!.items.push(x);
    }
    return out;
  }, [items]);
  // 고른 문제가 목차 안에서 보이도록 처음 한 번 스크롤한다
  useEffect(() => { active.current?.scrollIntoView({ block: "center" }); }, [current]);

  return (
    <nav aria-label="문제 목차" className="hidden max-h-[calc(100dvh-8rem)] overflow-auto rounded-2xl border border-line bg-paper p-2 lg:sticky lg:top-20 lg:mt-6 lg:block">
      {groups.map((g) => (
        <details key={g.name} open={g.items.some((x) => x.id === current) || undefined} className="mb-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold hover:bg-cream">
            <span className="truncate">{g.name}</span>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-mute">{g.items.filter((x) => doneOf(x).length === 3).length}/{g.items.length}</span>
          </summary>
          <ol className="space-y-1 pb-1 pl-2">
            {g.items.map((x, i) => (
              <li key={x.id}>
                {x.locked ? (
                  <span className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-mute">🔒 <span className="truncate">{i + 1}. {x.title}</span></span>
                ) : (
                  <Link ref={x.id === current ? active : undefined} href={practicePath(category, x.id)} aria-current={x.id === current ? "page" : undefined}
                    className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${x.id === current ? "bg-mocha-tint font-bold" : "hover:bg-cream"}`}>
                    <span className="truncate">{i + 1}. {x.title}</span>
                    <StageDots done={doneOf(x)} />
                  </Link>
                )}
              </li>
            ))}
          </ol>
        </details>
      ))}
    </nav>
  );
}
