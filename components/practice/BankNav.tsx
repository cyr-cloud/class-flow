"use client";

// 문제은행(PRAC-08) 문제 화면 왼쪽 목차: 단원마다 접고 펼친다(PracticeNav와 같은 모양). 점: 초록 = 풀었어요 · 회색 = 정답을 먼저 봄.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { bankPath, type BankListItem } from "@/lib/practice/tree";
import { useBankProgress } from "@/lib/practice/bankProgress";

interface Props { subject: string; subjectName: string; items: BankListItem[]; current: string; userId: string }

export function BankDot({ state }: { state?: { ok: boolean } }) {
  return <i aria-label={state ? (state.ok ? "풀었어요" : "정답을 봤어요") : "아직 안 풀었어요"}
    className={`block h-2 w-2 shrink-0 rounded-full ${state ? (state.ok ? "bg-tendril" : "bg-line-strong") : "bg-gardenia"}`} />;
}

export default function BankNav({ subject, subjectName, items, current, userId }: Props) {
  const done = useBankProgress(userId);
  const active = useRef<HTMLAnchorElement>(null);
  const groups = useMemo(() => {
    const out: { name: string; items: BankListItem[] }[] = [];
    for (const x of items) {
      const g = out.find((o) => o.name === x.unit);
      if (g) g.items.push(x); else out.push({ name: x.unit, items: [x] });
    }
    return out;
  }, [items]);
  // 고른 문제가 목차 안에서 보이도록 목차 칸만 스크롤한다(scrollIntoView는 화면 전체가 같이 내려가 제목이 가려진다)
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = active.current, nav = box.current;
    if (el && nav) nav.scrollTop = el.offsetTop - nav.clientHeight / 2;
  }, [current]);
  const [drawer, setDrawer] = useState(false);

  const list = (onPick?: () => void) => (
    <>
      <Link href="/practice" className="mb-1 block rounded-xl px-3 py-2 text-xs text-mute hover:bg-cream">← 빈칸 놀이터 · {subjectName}</Link>
      {groups.map((g) => (
        <details key={g.name} open={g.items.some((x) => x.id === current) || undefined} className="mb-1">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold hover:bg-cream">
            <span className="truncate">{g.name}</span>
            <span className="shrink-0 text-xs font-semibold tabular-nums text-mute">{g.items.filter((x) => done[x.id]?.ok).length}/{g.items.length}</span>
          </summary>
          <ol className="space-y-1 pb-1 pl-2">
            {g.items.map((x, i) => (
              <li key={x.id}>
                <Link ref={x.id === current && !onPick ? active : undefined} href={bankPath(subject, x.id)} onClick={onPick} aria-current={x.id === current ? "page" : undefined}
                  className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm ${x.id === current ? "bg-mocha-tint font-bold" : "hover:bg-cream"}`}>
                  <span className="truncate">{i + 1}. {x.title.replace(/`/g, "")}</span>
                  <BankDot state={done[x.id]} />
                </Link>
              </li>
            ))}
          </ol>
        </details>
      ))}
    </>
  );
  return (
    <>
      <nav ref={box} aria-label="문제 목차" className="relative hidden max-h-[calc(100dvh-10.5rem)] overflow-auto rounded-2xl border border-line bg-paper p-2 lg:sticky lg:top-30 lg:mt-6 lg:block">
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
