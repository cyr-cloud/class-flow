"use client";

// 새해 붉은 양 떼(GAME-335). 자리는 lib/space/sheep.ts가 시각으로 정한다. 다시 그리지 않고 매 장면 위치만 옮긴다
import { useEffect, useRef } from "react";
import { pace, paceOf, put } from "@/lib/space/calm";
import { CATCH_NEAR, flee, gait, SHEEP_COUNT, sheepAt, type Away, type Gait, type Sheep } from "@/lib/space/sheep";
import type { Spot } from "@/lib/space/world";
import styles from "./SheepFlock.module.css";

/** near: 잡을 수 있는 양이 바뀔 때만 부른다. caught: 방금 잡은 양(폴짝 뛰며 운다) */
export default function SheepFlock({ me, caught, onNear, onCatch }: { me: () => Spot | null; caught: number | null; onNear: (id: number | null) => void; onCatch: (id: number) => void }) {
  const els = useRef<(HTMLButtonElement | null)[]>([]);
  const now = useRef({ me, onNear, caught });
  useEffect(() => { now.current = { me, onNear, caught }; });
  useEffect(() => {
    const off = Array.from({ length: SHEEP_COUNT }, (): Away & { rest: number } => ({ dx: 0, dy: 0, rest: 0 }));
    const walk: Gait[] = sheepAt(Date.now()).map((s) => ({ x: s.x, y: s.y, vx: 0, speed: 0, left: s.left, turned: 0 }));
    let last = performance.now(), near: number | null = null;
    const draw = (t: number) => {
      const ms = t - last; last = t;
      const mine = now.current.me(), list = sheepAt(Date.now());
      let best: { id: number; d: number } | null = null;
      list.forEach((s: Sheep, i) => {
        const el = els.current[i], held = now.current.caught === i, run = !held && t > off[i].rest && flee(s, off[i], mine, ms), x = s.x + off[i].dx, y = s.y + off[i].dy;
        const d = mine ? Math.hypot(x - mine.x, y - mine.y) : Infinity;
        // 잡을 만큼 다가가면 0.9초 멈칫한다. 버튼이 뜨자마자 또 달아나지 않게
        if (d < CATCH_NEAR && t > off[i].rest + 2500) off[i].rest = t + 900;
        if (d < CATCH_NEAR + 25 && (!best || d < best.d)) best = { id: i, d };
        if (!el) return;
        el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        el.style.zIndex = String(Math.round(y));
        const g = gait(walk[i], x, y, t, ms);
        // 구석에 몰려 더 못 가면 제자리 뛰기 대신 선다
        put(el, "left", String(g.left)); put(el, "pose", held ? "hop" : run && g.speed > 60 ? "run" : g.speed < 16 || t < off[i].rest ? "graze" : "walk");
      });
      const id = (best as { id: number } | null)?.id ?? null;
      if (id !== near) { near = id; now.current.onNear(id); }
      return paceOf(els.current);
    };
    const stop = pace(draw);
    return () => { stop(); now.current.onNear(null); };
  }, []);
  return <>{Array.from({ length: SHEEP_COUNT }, (_, i) => (
    <button key={i} type="button" className={styles.sheep} data-far="" ref={(el) => { els.current[i] = el; }} tabIndex={-1} aria-label="붉은 양" onPointerDown={(e) => { if (now.current.caught === null) onCatch(i); e.stopPropagation(); }}>
      <i className={styles.shade} /><i className={styles.art} style={{ animationDelay: `${i * -0.13}s` }} />{caught === i && <b className={styles.cry}>메에!</b>}
    </button>
  ))}</>;
}
