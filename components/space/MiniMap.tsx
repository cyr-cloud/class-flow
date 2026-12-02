"use client";

// 마을 미니맵 (GAME-54). 내 자리·다른 사람·강아지·꼬마 AI를 점으로 보여 준다.
// 작은 지도를 누르면 큰 지도가 열리고, 큰 지도에서 누른 곳으로 걸어간다(2026-12-02 사용자 요청).
// 전광판에 노래가 나오면 무대에 음파 막대(2026-12-02 사용자 요청).

import { useEffect, useRef } from "react";
import { CHRISTMAS, GROUND, MAILBOX, PLACES, WORLD, type Spot } from "@/lib/space/world";
import { NPCS } from "@/lib/space/npcs";
import { BOARD } from "@/lib/space/screen";
import styles from "./MiniMap.module.css";

const SHORT: Record<string, string> = { "강의 도서관": "도서관", "집중 자습관": "자습관", "라이브 강의실": "라이브", "발표 무대": "무대", "연못 정원": "연못", "중앙 광장": "광장" };

export default function MiniMap({ read, onGo, playing, big = false, onOpen }: { read: () => { me: Spot | null; people: Spot[]; bot: Spot | null }; onGo: (p: Spot) => void; /** 전광판에 노래가 나오는 중 */ playing: boolean; /** 큰 지도로 그린다 */ big?: boolean; /** 작은 지도를 누르면 */ onOpen?: () => void }) {
  const svg = useRef<SVGSVGElement>(null), dots = useRef<SVGGElement>(null), me = useRef<SVGGElement>(null), bot = useRef<SVGGElement>(null);
  const get = useRef(read);
  useEffect(() => { get.current = read; });
  useEffect(() => {
    const draw = () => {
      const r = get.current(), g = dots.current;
      if (!g) return;
      while (g.childElementCount < r.people.length) { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("r", "48"); g.append(c); }
      while (g.childElementCount > r.people.length) g.lastElementChild!.remove();
      r.people.forEach((p, i) => { g.children[i].setAttribute("cx", String(p.x)); g.children[i].setAttribute("cy", String(p.y)); });
      me.current?.setAttribute("transform", r.me ? `translate(${r.me.x} ${r.me.y})` : "translate(-999 -999)");
      bot.current?.setAttribute("transform", r.bot ? `translate(${r.bot.x} ${r.bot.y})` : "translate(-999 -999)");
    };
    draw();
    const t = setInterval(draw, 150);
    return () => clearInterval(t);
  }, []);
  return (
    <div className={big ? styles.big : styles.map} onPointerDown={(e) => e.stopPropagation()}>
      <svg ref={svg} viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} role="button" aria-label={big ? "마을 지도. 누르면 그곳으로 걸어가요" : "미니맵. 누르면 큰 지도가 열려요"} onClick={(e) => {
        if (!big) { onOpen?.(); return; }
        const b = svg.current?.getBoundingClientRect();
        if (b) onGo({ x: ((e.clientX - b.left) / b.width) * WORLD.width, y: ((e.clientY - b.top) / b.height) * WORLD.height });
      }}>
        <rect width={WORLD.width} height={WORLD.height} fill="#a9b956" />
        {GROUND.map((r, i) => <rect key={i} x={r.left} y={r.top} width={r.right - r.left} height={r.bottom - r.top} rx="40" fill={r.kind === "deck" ? "#c99a63" : "#eedcc0"} />)}
        {[1680, 2520].map((x) => <ellipse key={x} cx={x} cy="2540" rx="200" ry="120" fill="#8fc6d8" />)}
        {CHRISTMAS ? <path d="M2100 1120 L2250 1440 L1950 1440 Z" fill="#5f8a4a" /> : <circle cx="2100" cy="1330" r="130" fill="#8fc6d8" />}
        <rect x={MAILBOX.x - 50} y={MAILBOX.y - 90} width="100" height="100" rx="24" fill="#e2542f" stroke="#fff" strokeWidth="16" />
        {NPCS.map((n) => <circle key={n.id} cx={n.x} cy={n.y - 20} r="46" fill="#8a5a3c" stroke="#fff" strokeWidth="16" />)}
        {PLACES.map((p) => <text key={p.name} x={(p.left + p.right) / 2} y={p.name === "중앙 광장" ? 1720 : p.name === "연못 정원" ? 2420 : (p.top + p.bottom) / 2 + 40}>{SHORT[p.name] ?? p.name}</text>)}
        {playing && (
          <g className={styles.wave} transform={`translate(${BOARD.x} ${BOARD.y + 60})`} aria-label="무대에서 노래가 나오고 있어요">
            {[-150, -75, 0, 75, 150].map((x, i) => <rect key={x} x={x - 26} y={-150} width="52" height="300" rx="26" style={{ animationDelay: `${-i * 0.23}s` }} />)}
          </g>
        )}
        <g ref={dots} className={styles.people} />
        <g ref={bot} className={styles.bot}><path d="M0 -110 L26 -34 L106 -34 L42 14 L66 90 L0 44 L-66 90 L-42 14 L-106 -34 L-26 -34 Z" /></g>
        <g ref={me} className={styles.me}><circle r="150" className={styles.ring} /><circle r="74" /></g>
      </svg>
    </div>
  );
}
