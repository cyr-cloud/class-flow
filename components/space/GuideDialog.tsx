"use client";

// 존별 할 거리 안내 (GAME-203). 위쪽 「🧭 할 거리」로 연다. 존마다 어떤 콘텐츠가 있고 어떻게 하는지, 무엇을 받는지 보여 준다.
// 지금 있는 존의 콘텐츠는 「여기로 가기」를 누르면 그 자리로 걸어간다. 다른 존은 들어가는 방법만 알려 준다.

import type { TodayKey, TodayProgress } from "@/lib/space/todayProgress";
import { useEffect, useRef, useState } from "react";
import { GUIDE, GUIDE_ANYWHERE, GUIDE_ANYWHERE_MORE, GUIDE_KEYS, GUIDE_ZONES_ALL, shownZones, type GuidePlace } from "@/lib/space/guide";

/** 키와 하는 일을 한 칸씩(안내 창 · 공개 가이드 공용) */
export function GuideKeys() {
  return <dl className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">{GUIDE_KEYS.map((k) => (
    <div key={k.key} className="flex items-center gap-2 rounded-xl bg-cream px-3 py-2 text-sm"><dt><kbd className="inline-block min-w-8 whitespace-nowrap rounded-md border border-line-strong bg-paper px-2 py-0.5 text-center font-sans text-xs font-black text-ink">{k.key}</kbd></dt><dd className="text-ink-soft">{k.does}</dd></div>
  ))}</dl>;
}

export default function GuideDialog({ where, creatorOn = false, golmokOn = false, onApply, onGo, onClose }: { where: GuidePlace; creatorOn?: boolean; golmokOn?: boolean; /** 입점 신청이 열렸을 때만(GAME-309) */ onApply?: () => void; onGo: (p: { x: number; y: number }) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<GuidePlace>(where);
  /** 오늘 미션 진행(2026-12-22). 창을 열 때 한 번 읽는다 */
  const [today, setToday] = useState<TodayProgress | null>(null);
  /** 「자세히 보기」를 펼친 카드(2026-12-22 사용자 「자세히 보기 버튼 추가해서」). 열쇠는 존 + 이름, 「어느 존에서나」는 'anywhere' */
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const toggle = (k: string) => setOpen((prev) => { const next = new Set(prev); if (next.has(k)) next.delete(k); else next.add(k); return next; });
  useEffect(() => {
    ref.current?.showModal();
    let alive = true;
    fetch("/api/space/today").then((r) => (r.ok ? r.json() : null)).then((d: { today?: TodayProgress } | null) => { if (alive && d?.today) setToday(d.today); }).catch(() => undefined);
    return () => { alive = false; };
  }, []);
  /** 존 탭에 붙일 「오늘 미션 n/m」: 그 존에서 다 끝낸 미션 수 / 미션 수 */
  const zoneDone = (z: GuidePlace) => {
    const rooms = GUIDE[z].flatMap((it) => (it.room && today?.[it.room as TodayKey] ? [today[it.room as TodayKey]!] : []));
    return rooms.length ? { done: rooms.filter((v) => v.done >= v.total).length, total: rooms.length } : null;
  };
  const zone = GUIDE_ZONES_ALL.find((z) => z.id === tab) ?? GUIDE_ZONES_ALL[0];
  const here = tab === where;
  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="guide-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[90dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 bg-cream px-6 pb-3 pt-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 id="guide-title" className="text-2xl font-bold">🧭 할 거리</h2>
            <p className="mt-1 text-sm text-ink-soft">존마다 무엇을 할 수 있는지 모았어요. 지금 있는 존은 눌러서 바로 갈 수 있어요.</p>
          </div>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
        </div>
        <div role="tablist" aria-label="존" className="mt-3 flex flex-wrap gap-1.5">
          {shownZones(where, { creator: creatorOn, golmok: golmokOn }).map((z) => (
            <button key={z.id} type="button" role="tab" aria-selected={tab === z.id} onClick={() => setTab(z.id)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-bold ${tab === z.id ? "border-ink bg-ink text-white" : "border-line-strong bg-paper text-ink-soft"}`}>
              {z.label}{z.id === where && <span className="ml-1 text-[11px] font-bold opacity-80">(지금 여기)</span>}{(() => { const d = zoneDone(z.id); return d && <span className={`ml-1.5 rounded-full px-1.5 text-[11px] font-black ${d.done >= d.total ? "bg-tendril text-white" : "bg-[#e5484d] text-white"}`}>{d.done >= d.total ? "✓" : `${d.done}/${d.total}`}</span>; })()}
            </button>
          ))}
        </div>
      </div>
      <div className="px-6 pb-6 pt-4">
        {onApply && <button type="button" onClick={onApply} className="mb-3 flex w-full items-center gap-3 rounded-2xl border-2 border-mocha bg-mocha-tint px-4 py-3 text-left"><span aria-hidden="true" className="text-2xl">🎪</span><span><b className="block">야시장 입점 신청</b><small className="text-ink-soft">내가 만든 옷, 탈것, 꾸미기를 내 브랜드로 팔아요. 월요일부터 목요일까지 받아요.</small></span></button>}
        {!here && <p className="mb-3 rounded-2xl bg-gardenia px-4 py-2.5 text-sm text-ink-soft">{zone.enter}</p>}
        <ul className="grid gap-2 sm:grid-cols-2">
          {GUIDE[tab].map((it) => (
            <li key={it.name} className="flex flex-col rounded-2xl border border-line p-3.5">
              <h3 className="text-base font-bold">{it.name}{it.isNew && <span className="ml-1.5 rounded-full bg-mocha px-2 py-0.5 align-middle text-[10px] font-black text-white">NEW</span>}
                {it.room && today?.[it.room as TodayKey] && (() => { const v = today[it.room as TodayKey]!; return v.done < v.total
                  ? <span className="ml-1.5 rounded-full border-2 border-[#e5484d] bg-[#fdecec] px-2 py-0.5 align-middle text-[11px] font-black text-[#d9432f]">오늘 {v.done}/{v.total}</span>
                  : <span className="ml-1.5 rounded-full bg-tendril px-2 py-0.5 align-middle text-[11px] font-black text-white">오늘 다 했어요 ✓</span>; })()}</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{it.how}</p>
              {it.get && <p className="mt-1.5 text-xs font-bold text-mocha-deep">🐾 {it.get}</p>}
              {it.need && <p className="mt-1 text-xs text-mute">조건: {it.need}</p>}
              {it.more && it.more.length > 0 && (() => { const k = `${tab}:${it.name}`, on = open.has(k), id = `guide-more-${tab}-${GUIDE[tab].indexOf(it)}`; return <>
                <button type="button" aria-expanded={on} aria-controls={id} onClick={(e) => { e.stopPropagation(); toggle(k); }}
                  className="mt-2 self-start rounded-full border border-line-strong bg-cream px-3 py-1 text-xs font-bold text-ink-soft hover:bg-gardenia">{on ? "접기 ▴" : "자세히 보기 ▾"}</button>
                {on && <ul id={id} className="mt-2 list-disc space-y-1 rounded-xl bg-cream py-2.5 pl-7 pr-3 text-[13px] leading-relaxed text-ink-soft">{it.more.map((t) => <li key={t}>{t}</li>)}</ul>}
              </>; })()}
              {here && it.spot && (
                <button type="button" onClick={() => { onGo(it.spot!); ref.current?.close(); }} className="mt-2.5 self-start rounded-full bg-ink px-3.5 py-1.5 text-xs font-bold text-white">여기로 가기 ›</button>
              )}
            </li>
          ))}
        </ul>
        <h3 className="mt-6 text-base font-bold">어느 존에서나</h3>
        <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink-soft">
          {GUIDE_ANYWHERE.map((t) => <li key={t}>{t}</li>)}
        </ul>
        <h4 className="mt-4 text-sm font-bold">키보드로 하기</h4>
        <GuideKeys />
        <button type="button" aria-expanded={open.has("anywhere")} aria-controls="guide-more-anywhere" onClick={(e) => { e.stopPropagation(); toggle("anywhere"); }}
          className="mt-2 rounded-full border border-line-strong bg-cream px-3 py-1 text-xs font-bold text-ink-soft hover:bg-gardenia">{open.has("anywhere") ? "접기 ▴" : "자세히 보기 ▾"}</button>
        {open.has("anywhere") && <ul id="guide-more-anywhere" className="mt-2 list-disc space-y-1 rounded-xl bg-cream py-2.5 pl-7 pr-3 text-[13px] leading-relaxed text-ink-soft">{GUIDE_ANYWHERE_MORE.map((t) => <li key={t}>{t}</li>)}</ul>}
      </div>
    </dialog>
  );
}
