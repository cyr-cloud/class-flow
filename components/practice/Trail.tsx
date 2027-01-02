"use client";

// 오솔길 진도(PRAC-21, 2026-12-15 사용자 「현재 카테고리에서 어느 정도까지 달성했는지 오솔길 그림 위에 발자국으로 달성도 표시」
// · 「맨 위쪽에 오솔길 표시하면 좋겠고, 소과목 기준으로」). 화면 맨 위 가로 띠: 단원 = 이정표, 푼 문제 = 발자국.
// 발자국(보상) 수와 헷갈리지 않게 글은 늘 「n문제 중 m문제」로 쓴다. 자리 계산은 lib/practice/trail.ts,
// 그림(풀밭·흙길·발자국·팻말·깃발·장식)은 Codex 이미지 생성(public/ui/trail, docs/practice-illustrations.md). 2026-12-15 사용자 「디자인 같은 건 코덱스 이용해서 이쁘게」

import Link from "next/link";
import { useEffect, useId, useSyncExternalStore } from "react";
import { bankPath, bankSubject, groupName, theoryPath, type BankTheoryRef } from "@/lib/practice/tree";
import { theoryKey, useTheoryRead } from "@/lib/practice/theoryRead";
import { practiceCategory, practicePath, type PracticeCategoryId, type PracticeSource, type StageDone } from "@/lib/practice/categories";
import { useBankProgress } from "@/lib/practice/bankProgress";
import { usePracticeLast } from "@/lib/practice/progress";
import { buildTrail, FOOT_IMG, footPose, footprintSpots, trailPath, trailPoint, trailText, TRAIL_H, TRAIL_W, type TrailData, type TrailUnitIn } from "@/lib/practice/trail";
import { rememberTrail, useTrailLast } from "@/lib/practice/trailLast";
import { useDone } from "./PracticeBrowse";

const noop = () => () => {};
// 이 탭에서 이미 본 발자국 수(소과목마다). 늘어난 만큼만 살짝 움직인다
const seen = new Map<string, number>();

const ART = "/ui/trail";
// 길가 장식(Codex 그림): 길 좌표 t와 길에서 떨어진 정도(+아래, -위), 크기
const DECO = [
  { f: "deco1", t: 0.07, off: -24, s: 13 }, { f: "deco3", t: 0.2, off: 25, s: 12 }, { f: "deco2", t: 0.33, off: -23, s: 11 },
  { f: "deco4", t: 0.47, off: 25, s: 13 }, { f: "deco5", t: 0.6, off: -24, s: 13 }, { f: "deco2", t: 0.72, off: 24, s: 10 },
  { f: "deco3", t: 0.85, off: -24, s: 12 }, { f: "deco1", t: 0.93, off: 24, s: 12 },
];

/** 발자국 도장 하나(그림). 왼발 그림을 돌리고, 오른발은 좌우로 뒤집는다 */
function Foot({ x, y, angle, left, ghost = false, fresh = false, delay = 0, scale = 1 }: { x: number; y: number; angle: number; left: boolean; ghost?: boolean; fresh?: boolean; delay?: number; scale?: number }) {
  const pose = footPose({ angle, left });
  const w = FOOT_IMG.w * scale, h = FOOT_IMG.h * scale;
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${pose.rotate.toFixed(1)}) scale(${pose.mirror ? -1 : 1} 1)`} opacity={ghost ? 0.16 : 1}>
      <g className={fresh ? "trail-step-new" : undefined} style={fresh ? { animationDelay: `${delay}ms` } : undefined}>
        <image href={`${ART}/foot.webp`} x={-w / 2} y={-h / 2} width={w} height={h} />
      </g>
    </g>
  );
}

/** 흙길 무늬(Codex 그림)를 길 선에 입힌다. 같은 화면에 여러 개가 있어 id를 나눈다 */
function DirtPattern({ id, size }: { id: string; size: number }) {
  return (
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width={size} height={size}>
        <image href={`${ART}/dirt.webp`} width={size} height={size} />
      </pattern>
    </defs>
  );
}

/** 작은 오솔길: 과목 카드·좁은 화면용. 10칸 중 진도만큼 발자국 */
export function TrailMini({ fill, className = "" }: { fill: number; className?: string }) {
  const id = `dirt-${useId().replace(/:/g, "")}`;
  const slots = 10, k = Math.round(Math.max(0, Math.min(1, fill)) * slots);
  const pt = (t: number) => ({ x: 6 + t * 170, y: 15 + 5 * Math.sin(t * Math.PI * 3), angle: (Math.atan((5 * Math.PI * 3 * Math.cos(t * Math.PI * 3)) / 170) * 180) / Math.PI });
  const d = (a: number, b: number) => Array.from({ length: 31 }, (_, i) => { const p = pt(a + ((b - a) * i) / 30); return `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`; }).join(" ");
  return (
    <svg viewBox="0 0 200 30" className={`block h-8 w-full ${className}`} aria-hidden>
      <DirtPattern id={id} size={40} />
      <path d={d(0, 1)} fill="none" stroke={`url(#${id})`} strokeOpacity="0.35" strokeWidth="8" strokeLinecap="round" />
      {k > 0 && <path d={d(0, k / slots)} fill="none" stroke={`url(#${id})`} strokeWidth="8" strokeLinecap="round" />}
      {Array.from({ length: slots }, (_, i) => { const p = pt((i + 0.5) / slots); const left = i % 2 === 0; return <Foot key={i} x={p.x} y={p.y + (left ? -2 : 2)} angle={p.angle} left={left} ghost={i >= k} scale={0.85} />; })}
      <image href={`${ART}/${fill >= 1 ? "flagdone" : "flag"}.webp`} x="180" y="0" width="20" height="26" />
    </svg>
  );
}

/** 맨 위 오솔길 띠. track = 새 발자국을 알아보는 열쇠(소과목). 그림(풀밭·흙길·발자국·팻말·깃발·장식)은 Codex로 만든 것 */
export function TrailBand({ eyebrow, name, href, data, track }: { eyebrow: string; name: string; href?: string; data: TrailData; track: string }) {
  const id = `dirt-${useId().replace(/:/g, "")}`;
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const from = hydrated ? seen.get(track) ?? data.solved : data.solved;
  useEffect(() => { if (hydrated) seen.set(track, data.solved); }, [hydrated, track, data.solved]);
  const n = data.slots.length;
  const spots = footprintSpots(data.slots);
  const ghosts = footprintSpots(data.slots.map((v) => (v >= 1 ? 0 : 1)));
  const end = trailPoint(1), here = trailPoint(data.next?.at ?? 1);
  const done = data.total > 0 && data.solved >= data.total;
  const nextUnit = data.next ? data.units.findIndex((u) => u.solved < u.total) : -1;
  return (
    <section aria-label="진도 오솔길" className="page-shell pt-3">
      <div className="flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-cover bg-center px-3 py-2" style={{ backgroundImage: `url(${ART}/meadow.webp)` }}>
        <div className="w-40 shrink-0 rounded-xl bg-paper/85 px-3 py-1.5 sm:w-44">
          <p className="eyebrow truncate text-mute">{eyebrow}</p>
          {href ? <Link href={href} className="block truncate font-bold text-ink hover:text-mocha">{name}</Link> : <b className="block truncate text-ink">{name}</b>}
          <p className="text-xs tabular-nums text-ink-soft">진도 {data.total}문제 중 <b className="text-ink">{data.solved}문제</b></p>
          {data.next && <Link href={data.next.href} className="text-xs font-semibold text-mocha-deep hover:text-mocha">이어 걷기 →</Link>}
          {done && <p className="text-xs font-semibold text-tendril-deep">끝까지 걸었어요</p>}
        </div>
        <p className="sr-only">{trailText(name, data)}</p>
        <div className="min-w-0 flex-1 rounded-xl bg-paper/70 px-2 md:hidden"><TrailMini fill={data.fill} /></div>
        <div className="relative hidden min-w-0 flex-1 md:block" style={{ aspectRatio: `${TRAIL_W} / ${TRAIL_H}` }}>
          <svg viewBox={`0 0 ${TRAIL_W} ${TRAIL_H}`} className="absolute inset-0 h-full w-full" aria-hidden>
            <DirtPattern id={id} size={70} />
            {DECO.map((d, i) => { const p = trailPoint(d.t); return <image key={i} href={`${ART}/${d.f}.webp`} x={p.x - d.s / 2} y={p.y + d.off - d.s / 2} width={d.s} height={d.s} />; })}
            {/* 흙길: 아직 안 걸은 곳은 흐리게, 걸은 칸은 진하게(코드 문제는 단계만큼 칸 일부) */}
            <path d={trailPath(0, 1)} fill="none" stroke={`url(#${id})`} strokeOpacity="0.3" strokeWidth="18" strokeLinecap="round" />
            {data.slots.map((v, i) => v > 0 && <path key={i} d={trailPath(i / n, (i + v) / n)} fill="none" stroke={`url(#${id})`} strokeOpacity="0.75" strokeWidth="18" />)}
            {ghosts.map((s, i) => <Foot key={`g${i}`} x={s.x} y={s.y} angle={s.angle} left={s.left} ghost />)}
            {spots.map((s, i) => <Foot key={i} x={s.x} y={s.y} angle={s.angle} left={s.left} fresh={i >= from} delay={(i - from) * 90} />)}
            {data.units.slice(1).map((u) => { const p = trailPoint(u.from); return <image key={u.name} href={`${ART}/sign.webp`} x={p.x - 11} y={p.y - 34} width="22" height="23" />; })}
            <image href={`${ART}/${done ? "flagdone" : "flag"}.webp`} x={end.x + 4} y={end.y - 40} width="34" height="44" />
          </svg>
          {data.units.map((u, i) => {
            const p = trailPoint((u.from + u.to) / 2);
            const full = u.solved >= u.total, now = i === nextUnit;
            return (
              <Link key={u.name} href={u.href} title={`${u.name}, ${u.total}문제 중 ${u.solved}문제`}
                className={`absolute -translate-x-1/2 truncate rounded-full border bg-paper/95 px-2 py-0.5 text-[11px] leading-tight tabular-nums shadow-sm hover:border-mocha ${full ? "border-tendril text-tendril-deep" : now ? "border-mocha font-semibold text-mocha-deep" : "border-line text-ink-soft"}`}
                style={{ left: `${(p.x / TRAIL_W) * 100}%`, maxWidth: `min(10rem, ${Math.max(8, (u.to - u.from) * 190)}%)`, ...(i % 2 ? { bottom: 0 } : { top: 0 }) }}>
                {u.name} {u.solved}/{u.total}
              </Link>
            );
          })}
          {data.next && (
            // 「지금 여기」 표식(Codex 그림)
            <Link href={data.next.href} aria-label={`지금 여기: ${data.next.title} 이어 풀기`} title={`지금 여기: ${data.next.title}`}
              className="absolute w-[2.6%] min-w-6 -translate-x-1/2 -translate-y-1/2 transition-transform hover:scale-110"
              style={{ left: `${(here.x / TRAIL_W) * 100}%`, top: `${(here.y / TRAIL_H) * 100}%` }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 3KB 작은 그림 */}
              <img src={`${ART}/here.webp`} alt="" className="block w-full drop-shadow" />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

// --- 데이터 붙이기: 문제은행(과목) · 파이썬 기초(카테고리) ---

export interface BankTrailUnit { name: string; items: { id: string; title: string }[] }

export function useBankTrail(subject: string, units: BankTrailUnit[], userId: string, theory: readonly BankTheoryRef[] = []): TrailData {
  const done = useBankProgress(userId);
  const read = useTheoryRead(userId);
  return buildTrail(units.map((u) => {
    const t = theory.find((x) => x.unit === u.name);
    return {
      name: u.name,
      items: u.items.map((x) => ({ id: x.id, title: x.title.replace(/`/g, ""), href: bankPath(subject, x.id), done: done[x.id]?.ok ? 1 : 0 })),
      intro: t && !read.has(theoryKey(subject, t.n)) ? { href: theoryPath(subject, t.n), title: `${u.name} 이론 정리` } : undefined,
    };
  }));
}

export function BankTrail({ subject, units, userId, remember = true, theory = [] }: { subject: string; units: BankTrailUnit[]; userId: string; remember?: boolean; theory?: readonly BankTheoryRef[] }) {
  const s = bankSubject(subject);
  const data = useBankTrail(subject, units, userId, theory);
  useEffect(() => { if (remember) rememberTrail(userId, "bank", subject); }, [remember, userId, subject]);
  return <TrailBand eyebrow={`진도: ${s ? groupName(s.group) : ""}`} name={s?.name ?? subject} href={bankPath(subject)} data={data} track={`bank:${subject}`} />;
}

export interface PyTrailItem { id: string; title: string; source: PracticeSource; chapter?: string | null; locked: boolean }

export function pyUnits(category: PracticeCategoryId, items: PyTrailItem[], doneOf: (x: { id: string; source: PracticeSource }) => StageDone[]): TrailUnitIn[] {
  const out: TrailUnitIn[] = [];
  for (const x of items) {
    if (x.locked) continue;
    const name = x.source !== "library" ? `훈련장: ${x.chapter || "훈련 문제"}` : "실습"; // 코드 고치기(fix)는 같은 장 묶음에 들어간다
    if (out.at(-1)?.name !== name) out.push({ name, items: [] });
    out.at(-1)!.items.push({ id: x.id, title: x.title, href: practicePath(category, x.id), done: doneOf(x).length / 3 });
  }
  return out;
}

export function PyTrail({ category, items, userId, trainDone, remember = true }: { category: PracticeCategoryId; items: PyTrailItem[]; userId: string; trainDone: Record<string, StageDone[]>; remember?: boolean }) {
  const doneOf = useDone(userId, trainDone);
  const data = buildTrail(pyUnits(category, items, doneOf));
  useEffect(() => { if (remember) rememberTrail(userId, "py", category); }, [remember, userId, category]);
  return <TrailBand eyebrow="진도: 코딩 / 파이썬 기초" name={practiceCategory(category).name} href={practicePath(category)} data={data} track={`py:${category}`} />;
}

/** 첫 화면 맨 위: 마지막으로 걸은 소과목 하나 */
export function HomeTrail({ userId, items, trainDone, bankUnits, bankTheory = {} }: { userId: string; items: (PyTrailItem & { category: PracticeCategoryId })[]; trainDone: Record<string, StageDone[]>; bankUnits: Record<string, BankTrailUnit[]>; bankTheory?: Record<string, BankTheoryRef[]> }) {
  const last = useTrailLast(userId);
  const py = usePracticeLast(userId).all;
  const pick = last ?? (py ? { kind: "py" as const, key: py.category } : null);
  if (pick?.kind === "bank" && bankUnits[pick.key]) return <BankTrail subject={pick.key} units={bankUnits[pick.key]} userId={userId} remember={false} theory={bankTheory[pick.key]} />;
  if (pick?.kind === "py" && items.some((x) => x.category === pick.key)) {
    const cat = pick.key as PracticeCategoryId;
    return <PyTrail category={cat} items={items.filter((x) => x.category === cat)} userId={userId} trainDone={trainDone} remember={false} />;
  }
  return (
    <section aria-label="진도 오솔길" className="page-shell pt-3">
      <div className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-paper px-4 py-3">
        <TrailMini fill={0} className="max-w-[10rem]" />
        <p className="text-sm text-ink-soft">아래에서 과목을 골라 첫 문제를 풀면, 여기에 그 과목의 오솔길과 발자국이 그려져요.</p>
      </div>
    </section>
  );
}
