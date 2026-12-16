import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { SPIRIT_NAMES, type Spirit } from "@/lib/space/spiritBlessing";
import styles from "./SpaceRoom.module.css";

export interface TraceReaction {
  id: string; kind: "generate" | "control" | "blocked"; element: Spirit; source: Spirit;
  place: string; x: number; y: number; bonus?: number; boosted?: boolean;
}
export type LiveTraceReaction = TraceReaction & { key: string; until: number };
export function SpiritTraceMarker({ trace, now, selected, onSelect, onClose }: {
  trace: { element: Spirit; x: number; y: number; expiresAt: number; boosted?: boolean; boost?: number; appears?: boolean };
  now: number; selected: boolean; onSelect: () => void; onClose: () => void;
}) {
  return <>
    <button type="button" className={styles.spiritTrace} style={{ left: trace.x, top: trace.y, zIndex: Math.round(trace.y), "--trace-scale": 1 + 0.12 * Math.min(trace.boost ?? (trace.boosted ? 1 : 0), 5) } as CSSProperties}
      aria-label={`${SPIRIT_NAMES[trace.element]} 표식 정보`} aria-pressed={selected}
      data-element={trace.element} data-boosted={trace.boosted || undefined}
      data-grow={trace.appears || undefined} data-fading={trace.expiresAt - now < 1500 || undefined}
      onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onSelect(); }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" draggable={false} style={{ animationDelay: `${-(trace.x % 7) / 3}s` }} src={`/media/spirit-traces/${trace.element}${trace.boosted ? "-boosted.webp" : ".png"}`} />
      {trace.boosted && <span className={styles.traceBoosted} title="상생 강화 · 클릭하여 남은 시간 확인">✦ 강화</span>}
    </button>
    <button type="button" className={styles.traceTimeButton} style={{ left: trace.x, top: trace.y + 48 }}
      aria-label={`${SPIRIT_NAMES[trace.element]} 표식 남은 시간`} aria-expanded={selected}
      onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onSelect(); }}>⏱ 남은 시간</button>
    {selected && typeof document !== "undefined" && createPortal(<div className={styles.traceInfo} role="dialog" aria-label={`${SPIRIT_NAMES[trace.element]} 표식 남은 시간`} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()}>
      <b>{SPIRIT_NAMES[trace.element]} 표식</b>
      <span>남은 시간 {traceTimeLeft(trace.expiresAt, now)}</span>
      <small>{trace.boosted ? "✦ 상생으로 수명이 늘어났어요" : "기본 수명 5분"}</small>
      <button type="button" aria-label="표식 정보 닫기" onClick={onClose}>✕</button>
    </div>, document.body)}
  </>;
}
export function SpiritTraceFeedback({ reaction }: { reaction: TraceReaction }) {
  const generate = reaction.kind === "generate";
  const sprite = `/media/spirit-traces/${reaction.element}${reaction.boosted ? "-boosted.webp" : ".png"}`;
  const label = generate ? (reaction.bonus ? `상생 +${Math.round(reaction.bonus / 1000)}초` : "상생 · 최대 10분")
    : reaction.kind === "control" ? "상극 · 제거" : "상극 · 심기 불가";
  return <div className={styles.traceReaction} data-kind={reaction.kind} style={{ left: reaction.x, top: reaction.y }}>
    <i className={styles.traceReactionRing} aria-hidden="true" />
    {reaction.kind === "control" && <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.traceDestroyed} src={sprite} alt="" />
      {Array.from({ length: 6 }, (_, index) => (
        // Each clipped piece flies separately from the removed sprite's original position.
        // eslint-disable-next-line @next/next/no-img-element
        <img key={index} className={styles.traceShard} src={sprite} alt=""
          style={{ clipPath: `inset(${Math.floor(index / 3) * 50}% ${100 - (index % 3 + 1) * 100 / 3}% ${50 - Math.floor(index / 3) * 50}% ${index % 3 * 100 / 3}%)`,
            "--shard-x": `${(index % 3 - 1) * 110}px`, "--shard-y": `${Math.floor(index / 3) ? 65 : -95}px`, "--shard-turn": `${(index % 3 - 1) * 35}deg` } as CSSProperties} />
      ))}
    </>}
    <span className={styles.traceReactionText}>{generate ? "✦" : "✕"} {label}<small>{SPIRIT_NAMES[reaction.source]} {generate ? "+" : "→"} {SPIRIT_NAMES[reaction.element]}</small></span>
  </div>;
}

export function traceTimeLeft(expiresAt: number, now: number) {
  const seconds = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  return `${Math.floor(seconds / 60)}분 ${String(seconds % 60).padStart(2, "0")}초`;
}
