"use client";

// 문제은행(PRAC-08) 문제 화면 왼쪽 목차: 단원마다 접고 펼친다(PracticeNav와 같은 모양). 점: 초록 = 풀었어요 · 회색 = 정답을 먼저 봄.

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { bankPath, theoryPath, type BankListItem, type BankTheoryRef } from "@/lib/practice/tree";
import { theoryKey, useTheoryRead } from "@/lib/practice/theoryRead";
import { useBankProgress } from "@/lib/practice/bankProgress";
import { RewardLeft } from "./BankFootprints";
import KindSticker from "./KindSticker";
import { setPath, setQuery } from "@/lib/practice/setsModel";

/** 강의별 묶음(PRAC-40)으로 들어왔을 때: 묶음 이름, 과목 전체로 나가는 링크, 같은 묶음의 다른 과목 */
export interface NavSet { id: string; title: string; others: { id: string; name: string }[]; units?: number; count?: number }

interface Props { subject: string; subjectName: string; groupName?: string; items: BankListItem[]; current: string; userId: string; rewards?: Record<string, { left: number; total: number } | null>; theory?: BankTheoryRef[]; set?: NavSet }

/** 목차 머리: 대분류(작게) 위에 과목(크게). 2026-12-14 사용자 「뭐가 대주제고 소주제인지 전혀 눈에 안 들어와」 */
export function NavHead({ groupName, subjectName, solved, total }: { groupName?: string; subjectName: string; solved: number; total: number }) {
  return (
    <div className="mb-2 border-b border-line px-3 pb-3 pt-2">
      <Link href="/practice" className="text-xs text-mute hover:text-mocha">배움 오솔길{groupName ? ` / ${groupName}` : ""}</Link>
      <p className="mt-0.5 flex items-baseline justify-between gap-2">
        <b className="text-base leading-snug text-ink">{subjectName}</b>
        <span className="shrink-0 text-xs tabular-nums text-mute">{solved}/{total}</span>
      </p>
    </div>
  );
}

/** 단원 줄: 펼침 표시 + 읽히는 크기의 굵은 제목, 진도는 작게 */
export function UnitSummary({ name, solved, total }: { name: string; solved: number; total: number }) {
  return (
    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold text-ink hover:bg-cream [&::-webkit-details-marker]:hidden">
      <span aria-hidden className="inline-block w-3 shrink-0 text-center text-mute transition-transform group-open/unit:rotate-90">›</span>
      <span className="min-w-0 flex-1 truncate" title={name}>{name}</span>
      <span className="shrink-0 text-xs font-normal tabular-nums text-mute">{solved}/{total}</span>
    </summary>
  );
}

export function BankDot({ state }: { state?: { ok: boolean } }) {
  return <i aria-label={state ? (state.ok ? "풀었어요" : "정답을 봤어요") : "아직 안 풀었어요"}
    className={`block h-2 w-2 shrink-0 rounded-full ${state ? (state.ok ? "bg-tendril" : "bg-line-strong") : "bg-gardenia"}`} />;
}

export default function BankNav({ subject, subjectName, groupName, items, current, userId, rewards = {}, theory = [], set }: Props) {
  const q = setQuery(set?.id);
  const done = useBankProgress(userId);
  const read = useTheoryRead(userId);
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
      {set && (
        <div className="mb-1 rounded-xl bg-mocha-tint px-3 py-2 text-xs">
          <p className="text-mute">강의 묶음</p>
          <Link href={setPath(set.id)} className="block font-bold text-ink hover:text-mocha-deep">{set.title}</Link>
          {set.count ? <p className="text-mute">이 강의 범위 {set.units}단원 · {set.count}문제 · <Link href={setPath(set.id)} className="underline underline-offset-2 hover:text-ink">범위 보기</Link></p> : null}
          <p className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
            <Link href={bankPath(subject)} className="text-mocha-deep underline underline-offset-2 hover:text-ink">과목 전체 보기</Link>
            {set.others.map((o) => <Link key={o.id} href={bankPath(o.id) + "?set=" + set.id} className="text-ink-soft hover:text-ink">{o.name}</Link>)}
          </p>
        </div>
      )}
      <NavHead groupName={groupName} subjectName={subjectName} solved={items.filter((x) => done[x.id]?.ok).length} total={items.length} />
      {groups.map((g) => (
        <details key={g.name} open={g.items.some((x) => x.id === current) || theory.some((t) => t.unit === g.name && `theory/${t.n}` === current) || undefined} className="group/unit mb-1">
          <UnitSummary name={g.name} solved={g.items.filter((x) => done[x.id]?.ok).length} total={g.items.length} />
          <ol className="mb-2 ml-4 space-y-0.5 border-l-2 border-line pl-2">
            {/* 단원 이론 쪽(PRAC-19): 번호 없이 단원 맨 위에 「읽기」 표시로. 진도 숫자에는 넣지 않는다 */}
            {theory.filter((t) => t.unit === g.name).map((t) => {
              const here = `theory/${t.n}` === current;
              return (
                <li key={`theory-${t.n}`}>
                  <Link ref={here && !onPick ? active : undefined} href={theoryPath(subject, t.n) + q} onClick={onPick} aria-current={here ? "page" : undefined}
                    className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] ${here ? "bg-mocha-tint font-bold text-ink" : "text-ink-soft hover:bg-cream hover:text-ink"}`}>
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span className="shrink-0 rounded border border-mocha/40 px-1 text-[10px] font-semibold text-mocha-deep">읽기</span>
                      <span className="truncate">이론 정리</span>
                    </span>
                    <span className={`shrink-0 text-[11px] ${read.has(theoryKey(subject, t.n)) ? "text-tendril" : "text-mute"}`}>{read.has(theoryKey(subject, t.n)) ? "읽음" : ""}</span>
                  </Link>
                </li>
              );
            })}
            {g.items.map((x, i) => (
              <li key={x.id}>
                <Link ref={x.id === current && !onPick ? active : undefined} href={bankPath(subject, x.id) + q} onClick={onPick} aria-current={x.id === current ? "page" : undefined}
                  title={`${i + 1}. ${x.title.replace(/`/g, "")}`}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] ${x.id === current ? "bg-mocha-tint font-bold text-ink" : "text-ink-soft hover:bg-cream hover:text-ink"}`}>
                  <span className="flex min-w-0 items-center gap-1.5"><KindSticker kind={x.kind} mode={x.mode} /><span className="truncate"><span className="tabular-nums text-mute">{i + 1}.</span> {x.title.replace(/`/g, "")}</span></span>
                  <span className="flex shrink-0 items-center gap-1.5"><RewardLeft v={rewards[x.id]} /><BankDot state={done[x.id]} /></span>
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
