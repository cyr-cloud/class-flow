"use client";

import { useEffect, useRef } from "react";
import { CATS, moveCats, type Cat } from "@/lib/space/cats";
import styles from "./SpaceRoom.module.css";

// 골목 길고양이(GAME-277). 자리와 걸음은 React를 거치지 않고 화면에 바로 적는다(매 프레임 다시 그리지 않게).
// 그림 한 줄(-act.webp): 걷기 4 · 앉기 · 낮잠. 걷는 그림은 모두 오른쪽을 보고 있어서 왼쪽으로 갈 때만 뒤집는다.
const CELL = { sit: 4, sleep: 5 };

export default function GolmokCats({ busy, left, mutter, onVisit }: { busy: string | null; left: string[]; mutter: { id: string; text: string } | null; onVisit: (c: Cat) => void }) {
  const bodies = useRef(new Map<string, HTMLButtonElement>()), tags = useRef(new Map<string, HTMLDivElement>()), talking = useRef(busy);
  useEffect(() => { talking.current = busy; }, [busy]);
  useEffect(() => {
    let id = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      const now = Date.now();
      moveCats(calm ? 0 : now, talking.current);
      for (const c of CATS) {
        const b = bodies.current.get(c.id), t = tags.current.get(c.id);
        if (!b || !t) continue;
        const cell = c.pose === "walk" ? Math.floor(now / (9600 / c.speed)) % 4 : CELL[c.pose];
        b.style.translate = t.style.translate = `${c.x}px ${c.y}px`;
        b.style.zIndex = String(c.y);
        const pic = b.lastElementChild as HTMLElement;
        pic.style.backgroundPositionX = `${cell * 20}%`;
        pic.style.scale = c.pose === "walk" && c.left ? "-1 1" : "1 1";
        t.dataset.pose = c.pose;
      }
      if (!calm) id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, []);
  return <>
    {CATS.map((c) => (
      <button key={c.id} ref={(e) => { if (e) bodies.current.set(c.id, e); else bodies.current.delete(c.id); }} type="button" className={styles.cat} tabIndex={-1} aria-label={`${c.name}에게 말 걸기`}
        onPointerDown={(e) => e.stopPropagation()} onClick={() => onVisit(c)} style={{ width: c.h, height: c.h }}>
        <i /><span style={{ backgroundImage: `url(/space/golmok/cats/${c.id}-act.webp)` }} />
      </button>
    ))}
    {CATS.map((c) => (
      <div key={c.id} ref={(e) => { if (e) tags.current.set(c.id, e); else tags.current.delete(c.id); }} className={`${styles.tag} ${styles.catTag}`}>
        <span className={styles.name} data-npc="true">{c.name}</span>
        <em style={{ bottom: c.h * 0.55 }} aria-hidden="true">Zzz</em>
        {left.includes(c.id) && busy !== c.id && mutter?.id !== c.id && <span className={styles.quizMark} style={{ bottom: c.h - 8 }} aria-hidden="true">퀴즈 <b>?</b></span>}
        {mutter?.id === c.id && busy !== c.id && <span className={styles.bubble} style={{ bottom: c.h - 4 }}>{mutter.text}</span>}
      </div>
    ))}
  </>;
}
