"use client";

// 미니맵 (GAME-54). 내 자리·다른 사람·꼬마 AI를 점으로 보여 준다.
// 작은 지도를 누르면 큰 지도가 열리고, 큰 지도에서 누른 곳으로 걸어간다(2026-12-02 사용자 요청).
// 존마다 바탕은 minimapLayers의 MINIMAPS에서 고른다(2026-12-03 사용자 「미니맵도 오피스랑 중세존 없다」).
// 점 크기는 마을(가로 4200) 기준으로 잡고, 더 큰 존은 그만큼 키워 화면에서 같은 크기로 보이게 한다.

import { useEffect, useRef } from "react";
import type { Spot } from "@/lib/space/world";
import { MINIMAPS, type MapCtx } from "./minimapLayers";
import styles from "./MiniMap.module.css";

/** 지도에 찍는 핀(사건 파일에서 지금 갈 곳, 2026-12-24 사용자 「지도에 위치정돈 찍어줘야하지않을까」) */
export interface MapPin { id: string; x: number; y: number; label: string }
export default function MiniMap({ place, read, onGo, ctx, pins = [], big = false, onOpen }: {
  /** 지금 있는 존(MINIMAPS의 키). 없는 존이면 그리지 않는다 */
  place: string;
  read: () => { me: Spot | null; people: Spot[]; bot: Spot | null };
  onGo: (p: Spot) => void;
  ctx: MapCtx; pins?: MapPin[];
  /** 큰 지도로 그린다 */
  big?: boolean;
  /** 작은 지도를 누르면 */
  onOpen?: () => void;
}) {
  const spec = MINIMAPS[place];
  const svg = useRef<SVGSVGElement>(null), dots = useRef<SVGGElement>(null), me = useRef<SVGGElement>(null), bot = useRef<SVGGElement>(null);
  const get = useRef(read);
  useEffect(() => { get.current = read; });
  const s = spec ? spec.world.width / 4200 : 1;
  useEffect(() => {
    const draw = () => {
      const r = get.current(), g = dots.current;
      if (!g) return;
      while (g.childElementCount < r.people.length) { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); g.append(c); }
      while (g.childElementCount > r.people.length) g.lastElementChild!.remove();
      r.people.forEach((p, i) => { const c = g.children[i]; c.setAttribute("r", String(48 * s)); c.setAttribute("cx", String(p.x)); c.setAttribute("cy", String(p.y)); });
      me.current?.setAttribute("transform", r.me ? `translate(${r.me.x} ${r.me.y}) scale(${s})` : "translate(-9999 -9999)");
      bot.current?.setAttribute("transform", r.bot ? `translate(${r.bot.x} ${r.bot.y}) scale(${s})` : "translate(-9999 -9999)");
    };
    draw();
    const t = setInterval(draw, 150);
    return () => clearInterval(t);
  }, [s]);
  if (!spec) return null;
  const { world, label, Layer } = spec;
  return (
    <div className={big ? styles.big : styles.map} data-place={place} onPointerDown={(e) => e.stopPropagation()}>
      <svg ref={svg} viewBox={`0 0 ${world.width} ${world.height}`} role="button" aria-label={big ? `${label} 지도. 누르면 그곳으로 걸어가요` : `${label} 미니맵. 누르면 큰 지도가 열려요`} style={{ ["--s" as string]: s }} onClick={(e) => {
        if (!big) { onOpen?.(); return; }
        const b = svg.current?.getBoundingClientRect();
        if (b) onGo({ x: ((e.clientX - b.left) / b.width) * world.width, y: ((e.clientY - b.top) / b.height) * world.height });
      }}>
        <Layer {...ctx} />
        <g ref={dots} className={styles.people} style={{ strokeWidth: 16 * s }} />
        <g ref={bot} className={styles.bot}><path d="M0 -110 L26 -34 L106 -34 L42 14 L66 90 L0 44 L-66 90 L-42 14 L-106 -34 L-26 -34 Z" /></g>
        <g ref={me} className={styles.me}><circle r="150" className={styles.ring} /><circle r="74" /></g>
        {pins.map((p) => { const right = p.x > world.width * 0.8, left = p.x < world.width * 0.2; return <g key={p.id} className={styles.pin} transform={`translate(${p.x} ${p.y}) scale(${s * (big ? 0.8 : 1.15)})`}><g className={styles.hop}><path d="M0 0 C-30 -70 -105 -110 -105 -190 A105 105 0 0 1 105 -190 C105 -110 30 -70 0 0 Z" /><text className={styles.mark} y="-140">!</text></g>{big && <text y={p.y < 480 * s ? 130 : -340} x={right ? 110 : left ? -110 : 0} style={{ textAnchor: right ? "end" : left ? "start" : "middle" }}>{p.label}</text>}</g>; })}
      </svg>
    </div>
  );
}
