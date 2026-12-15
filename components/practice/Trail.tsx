"use client";

// 오솔길 진도(PRAC-21, 2026-12-15 사용자 「현재 카테고리에서 어느 정도까지 달성했는지 오솔길 그림 위에 발자국으로 달성도 표시」
// · 「맨 위쪽에 오솔길 표시하면 좋겠고, 소과목 기준으로」). 화면 맨 위 가로 띠: 단원 = 이정표, 푼 문제 = 발자국.
// 발자국(보상) 수와 헷갈리지 않게 글은 늘 「n문제 중 m문제」로 쓴다. 그림은 SVG(lib/practice/trail.ts가 자리를 계산).

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { bankPath, bankSubject, groupName } from "@/lib/practice/tree";
import { practiceCategory, practicePath, type PracticeCategoryId, type PracticeSource, type StageDone } from "@/lib/practice/categories";
import { useBankProgress } from "@/lib/practice/bankProgress";
import { usePracticeLast } from "@/lib/practice/progress";
import { buildTrail, FOOT, footprintSpots, trailPath, trailPoint, trailText, TRAIL_H, TRAIL_W, type TrailData, type TrailUnitIn } from "@/lib/practice/trail";
import { rememberTrail, useTrailLast } from "@/lib/practice/trailLast";
import { useDone } from "./PracticeBrowse";

const noop = () => () => {};
// 이 탭에서 이미 본 발자국 수(소과목마다). 늘어난 만큼만 살짝 움직인다
const seen = new Map<string, number>();

function Foot({ x, y, angle, fresh = false, delay = 0, scale = 1 }: { x: number; y: number; angle: number; fresh?: boolean; delay?: number; scale?: number }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(${scale})`}>
      <g className={fresh ? "trail-step-new" : undefined} style={fresh ? { animationDelay: `${delay}ms` } : undefined}>
        {/* 앞(가는 쪽, +x)이 넓은 발바닥·발가락, 뒤가 작은 뒤꿈치 — lib/practice/trail.ts FOOT */}
        <ellipse cx={FOOT.sole.cx} cy="0" rx={FOOT.sole.rx} ry={FOOT.sole.ry} className="fill-mocha-deep" />
        <ellipse cx={FOOT.heel.cx} cy="0" rx={FOOT.heel.rx} ry={FOOT.heel.ry} className="fill-mocha-deep" />
        {FOOT.toes.map((t, i) => <circle key={i} cx={t.cx} cy={t.cy} r={FOOT.toeR} className="fill-mocha-deep" />)}
      </g>
    </g>
  );
}

/** 작은 오솔길: 과목 카드·좁은 화면용. 10칸 중 진도만큼 발자국 */
export function TrailMini({ fill, className = "" }: { fill: number; className?: string }) {
  const slots = 10, k = Math.round(Math.max(0, Math.min(1, fill)) * slots);
  const pt = (t: number) => ({ x: 6 + t * 176, y: 14 + 5 * Math.sin(t * Math.PI * 3), angle: (Math.atan((5 * Math.PI * 3 * Math.cos(t * Math.PI * 3)) / 176) * 180) / Math.PI });
  const d = (a: number, b: number) => Array.from({ length: 31 }, (_, i) => { const p = pt(a + ((b - a) * i) / 30); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(" ");
  return (
    <svg viewBox="0 0 200 28" className={`block h-7 w-full ${className}`} aria-hidden>
      <path d={d(0, 1)} className="fill-none stroke-gardenia" strokeWidth="7" strokeLinecap="round" />
      {k > 0 && <path d={d(0, k / slots)} className="fill-none stroke-mocha/25" strokeWidth="7" strokeLinecap="round" />}
      <path d={d(k / slots, 1)} className="fill-none stroke-line-strong" strokeWidth="1.5" strokeDasharray="1 5" strokeLinecap="round" />
      {Array.from({ length: k }, (_, i) => { const p = pt((i + 0.5) / slots); return <Foot key={i} x={p.x} y={p.y + (i % 2 ? 2.2 : -2.2)} angle={p.angle} scale={0.62} />; })}
      <line x1="190" y1="22" x2="190" y2="4" className="stroke-ink-soft" strokeWidth="1.5" />
      <path d="M190 4 L198 7 L190 10 Z" className={fill >= 1 ? "fill-tendril" : "fill-line-strong"} />
    </svg>
  );
}

/** 맨 위 오솔길 띠. track = 새 발자국을 알아보는 열쇠(소과목) */
export function TrailBand({ eyebrow, name, href, data, track }: { eyebrow: string; name: string; href?: string; data: TrailData; track: string }) {
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const from = hydrated ? seen.get(track) ?? data.solved : data.solved;
  useEffect(() => { if (hydrated) seen.set(track, data.solved); }, [hydrated, track, data.solved]);
  const spots = footprintSpots(data.slots);
  const end = trailPoint(1), here = trailPoint(data.next?.at ?? 1);
  const n = data.slots.length;
  const done = data.total > 0 && data.solved >= data.total;
  const nextUnit = data.next ? data.units.findIndex((u) => u.solved < u.total) : -1;
  return (
    <section aria-label="진도 오솔길" className="mx-auto max-w-7xl px-4 pt-3">
      <div className="flex items-center gap-4 rounded-2xl border border-line bg-paper px-4 py-2">
        <div className="w-40 shrink-0 sm:w-44">
          <p className="eyebrow truncate text-mute">{eyebrow}</p>
          {href ? <Link href={href} className="block truncate font-bold text-ink hover:text-mocha">{name}</Link> : <b className="block truncate text-ink">{name}</b>}
          <p className="text-xs tabular-nums text-ink-soft">진도 {data.total}문제 중 <b className="text-ink">{data.solved}문제</b></p>
          {data.next && <Link href={data.next.href} className="text-xs font-semibold text-mocha-deep hover:text-mocha">이어 걷기 →</Link>}
          {done && <p className="text-xs font-semibold text-tendril-deep">끝까지 걸었어요</p>}
        </div>
        <p className="sr-only">{trailText(name, data)}</p>
        <div className="min-w-0 flex-1 md:hidden"><TrailMini fill={data.fill} /></div>
        <div className="relative hidden min-w-0 flex-1 md:block" style={{ aspectRatio: `${TRAIL_W} / ${TRAIL_H}` }}>
          <svg viewBox={`0 0 ${TRAIL_W} ${TRAIL_H}`} className="absolute inset-0 h-full w-full" aria-hidden>
            <path d={trailPath(0, 1)} className="fill-none stroke-gardenia" strokeWidth="16" strokeLinecap="round" />
            <path d={trailPath(0, 1)} className="fill-none stroke-line-strong" strokeWidth="2" strokeDasharray="1 9" strokeLinecap="round" />
            {/* 푼 만큼 진한 길: 칸마다(코드 문제는 단계만큼 칸 일부) */}
            {data.slots.map((v, i) => v > 0 && <path key={i} d={trailPath(i / n, (i + v) / n)} className="fill-none stroke-mocha/30" strokeWidth="16" />)}
            {data.units.slice(1).map((u) => { const p = trailPoint(u.from); return <line key={u.name} x1={p.x} y1={p.y - 13} x2={p.x} y2={p.y + 13} className="stroke-line-strong" strokeWidth="2" strokeLinecap="round" />; })}
            <circle cx={trailPoint(0).x} cy={trailPoint(0).y} r="4" className="fill-ink-soft" />
            {spots.map((s, i) => <Foot key={i} x={s.x} y={s.y} angle={s.angle} fresh={i >= from} delay={(i - from) * 90} />)}
            <line x1={end.x + 16} y1={end.y + 12} x2={end.x + 16} y2={end.y - 26} className="stroke-ink-soft" strokeWidth="2.5" strokeLinecap="round" />
            <path d={`M${end.x + 16} ${end.y - 26} L${end.x + 34} ${end.y - 20} L${end.x + 16} ${end.y - 14} Z`} className={done ? "fill-tendril" : "fill-line-strong"} />
          </svg>
          {data.units.map((u, i) => {
            const p = trailPoint((u.from + u.to) / 2);
            const full = u.solved >= u.total, now = i === nextUnit;
            return (
              <Link key={u.name} href={u.href} title={`${u.name} · ${u.total}문제 중 ${u.solved}문제`}
                className={`absolute -translate-x-1/2 truncate rounded-full border bg-paper px-2 py-0.5 text-[11px] leading-tight tabular-nums hover:border-mocha ${full ? "border-tendril text-tendril-deep" : now ? "border-mocha font-semibold text-mocha-deep" : "border-line text-ink-soft"}`}
                style={{ left: `${(p.x / TRAIL_W) * 100}%`, maxWidth: `min(10rem, ${Math.max(8, (u.to - u.from) * 190)}%)`, ...(i % 2 ? { bottom: 0 } : { top: 0 }) }}>
                {u.name} {u.solved}/{u.total}
              </Link>
            );
          })}
          {data.next && (
            <Link href={data.next.href} aria-label={`지금 여기: ${data.next.title} 이어 풀기`} title={`지금 여기 · ${data.next.title}`}
              className="absolute grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[3px] border-mocha bg-paper shadow-sm hover:scale-110"
              style={{ left: `${(here.x / TRAIL_W) * 100}%`, top: `${(here.y / TRAIL_H) * 100}%` }}>
              <span className="h-1.5 w-1.5 rounded-full bg-mocha" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

// --- 데이터 붙이기: 문제은행(과목) · 파이썬 기초(카테고리) ---

export interface BankTrailUnit { name: string; items: { id: string; title: string }[] }

export function useBankTrail(subject: string, units: BankTrailUnit[], userId: string): TrailData {
  const done = useBankProgress(userId);
  return buildTrail(units.map((u) => ({ name: u.name, items: u.items.map((x) => ({ id: x.id, title: x.title.replace(/`/g, ""), href: bankPath(subject, x.id), done: done[x.id]?.ok ? 1 : 0 })) })));
}

export function BankTrail({ subject, units, userId, remember = true }: { subject: string; units: BankTrailUnit[]; userId: string; remember?: boolean }) {
  const s = bankSubject(subject);
  const data = useBankTrail(subject, units, userId);
  useEffect(() => { if (remember) rememberTrail(userId, "bank", subject); }, [remember, userId, subject]);
  return <TrailBand eyebrow={`진도 · ${s ? groupName(s.group) : ""}`} name={s?.name ?? subject} href={bankPath(subject)} data={data} track={`bank:${subject}`} />;
}

export interface PyTrailItem { id: string; title: string; source: PracticeSource; chapter?: string | null; locked: boolean }

export function pyUnits(category: PracticeCategoryId, items: PyTrailItem[], doneOf: (x: { id: string; source: PracticeSource }) => StageDone[]): TrailUnitIn[] {
  const out: TrailUnitIn[] = [];
  for (const x of items) {
    if (x.locked) continue;
    const name = x.source === "train" ? `훈련장 · ${x.chapter || "훈련 문제"}` : "실습";
    if (out.at(-1)?.name !== name) out.push({ name, items: [] });
    out.at(-1)!.items.push({ id: x.id, title: x.title, href: practicePath(category, x.id), done: doneOf(x).length / 3 });
  }
  return out;
}

export function PyTrail({ category, items, userId, trainDone, remember = true }: { category: PracticeCategoryId; items: PyTrailItem[]; userId: string; trainDone: Record<string, StageDone[]>; remember?: boolean }) {
  const doneOf = useDone(userId, trainDone);
  const data = buildTrail(pyUnits(category, items, doneOf));
  useEffect(() => { if (remember) rememberTrail(userId, "py", category); }, [remember, userId, category]);
  return <TrailBand eyebrow="진도 · 코딩 / 파이썬 기초" name={practiceCategory(category).name} href={practicePath(category)} data={data} track={`py:${category}`} />;
}

/** 첫 화면 맨 위: 마지막으로 걸은 소과목 하나 */
export function HomeTrail({ userId, items, trainDone, bankUnits }: { userId: string; items: (PyTrailItem & { category: PracticeCategoryId })[]; trainDone: Record<string, StageDone[]>; bankUnits: Record<string, BankTrailUnit[]> }) {
  const last = useTrailLast(userId);
  const py = usePracticeLast(userId).all;
  const pick = last ?? (py ? { kind: "py" as const, key: py.category } : null);
  if (pick?.kind === "bank" && bankUnits[pick.key]) return <BankTrail subject={pick.key} units={bankUnits[pick.key]} userId={userId} remember={false} />;
  if (pick?.kind === "py" && items.some((x) => x.category === pick.key)) {
    const cat = pick.key as PracticeCategoryId;
    return <PyTrail category={cat} items={items.filter((x) => x.category === cat)} userId={userId} trainDone={trainDone} remember={false} />;
  }
  return (
    <section aria-label="진도 오솔길" className="mx-auto max-w-7xl px-4 pt-3">
      <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-paper px-4 py-3">
        <TrailMini fill={0} className="max-w-[10rem]" />
        <p className="text-sm text-ink-soft">아래에서 과목을 골라 첫 문제를 풀면, 여기에 그 과목의 오솔길과 발자국이 그려져요.</p>
      </div>
    </section>
  );
}
