"use client";

import { useEffect, useRef } from "react";
import { pace } from "@/lib/space/calm";
import { CATS, eatCell, followLeft, HEARTS, moveCats, resetCats, type Cat } from "@/lib/space/cats";
import styles from "./SpaceRoom.module.css";

// 골목 길고양이(GAME-277). 자리와 걸음은 React를 거치지 않고 화면에 바로 적는다(매 프레임 다시 그리지 않게).
// 그림 한 줄(-act.webp): 걷기 4 · 앉기 · 낮잠. 걷는 그림은 모두 오른쪽을 보고 있어서 왼쪽으로 갈 때만 뒤집는다.
// 츄르 먹는 그림(-churu.webp)은 네 칸이고 한 칸이 300이라 260짜리보다 그만큼 크게 그린다.
const CELL = { sit: 4, sleep: 5 };

export default function GolmokCats({ busy, left, mutter, fed, given, me, onVisit }: { /** 고양이마다 준 츄르 수(친한 정도) */ given?: Record<string, number>; busy: string | null; /** 방금 츄르를 준 고양이 */ fed: string | null; me: () => { x: number; y: number } | undefined; left: string[]; mutter: { id: string; text: string } | null; onVisit: (c: Cat) => void }) {
  const bodies = useRef(new Map<string, HTMLButtonElement>()), tags = useRef(new Map<string, HTMLDivElement>()), talking = useRef(busy), mine = useRef(me);
  useEffect(() => { talking.current = busy; mine.current = me; }, [busy, me]);
  // 말을 걸면 츄르 먹는 그림을 미리 받아 둔다(줄 때 깜빡이지 않게)
  useEffect(() => { if (busy) new Image().src = `/space/golmok/cats/${busy}-churu.webp`; }, [busy]);
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      const now = Date.now();
      moveCats(calm ? 0 : now, talking.current, mine.current());
      for (const c of CATS) {
        const b = bodies.current.get(c.id), t = tags.current.get(c.id);
        if (!b || !t) continue;
        const eats = c.pose === "eat", cell = eats ? eatCell(now) : c.pose === "walk" ? Math.floor(now / (9600 / c.speed)) % 4 : CELL[c.pose as "sit" | "sleep"];
        b.style.translate = t.style.translate = `${c.x}px ${c.y}px`;
        b.style.zIndex = String(Math.round(c.y));
        b.style.opacity = t.style.opacity = c.fade ? "0" : "1";
        const pic = b.lastElementChild as HTMLElement;
        if ((pic.dataset.eat === "true") !== eats) { pic.dataset.eat = String(eats); pic.style.backgroundImage = `url(/space/golmok/cats/${c.id}-${eats ? "churu" : "act"}.webp)`; }
        pic.style.backgroundPositionX = eats ? `${cell * 100 / 3}%` : `${cell * 20}%`;
        pic.style.scale = c.pose === "walk" && c.left ? "-1 1" : "1 1";
        t.dataset.pose = c.pose;
        // 따라다니는 동안 남은 시간(2026-12-29 사용자 「따라오는 상태에서 호감도랑 따라오는거 몇분 남았는지 못보네」)
        const rest = followLeft(c.id, now), text = rest ? `${rest}초` : "", clock = t.querySelector("[data-clock]");
        if (clock && clock.textContent !== text) { clock.textContent = text; t.dataset.follow = String(!!rest); }
      }
      return 16;
    };
    draw();
    const stop = calm ? undefined : pace(draw);
    return () => { stop?.(); resetCats(); };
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
        <span className={styles.catFollow}>
          <span role="img" aria-label={`친한 정도 ${HEARTS}칸 중 ${Math.min(HEARTS, given?.[c.id] ?? 0)}칸`}>{Array.from({ length: HEARTS }, (_, i) => <b key={i} data-on={i < (given?.[c.id] ?? 0)}>♥</b>)}</span>
          <span>🐾 <span data-clock /></span>
        </span>
        <em style={{ bottom: c.h * 0.55 }} aria-hidden="true">Zzz</em>
        {fed === c.id && <span className={styles.churuHearts} style={{ bottom: c.h * 0.8 }} aria-hidden="true"><i>❤️</i><i>💛</i><i>❤️</i></span>}
        {left.includes(c.id) && busy !== c.id && fed !== c.id && mutter?.id !== c.id && <span className={styles.quizMark} style={{ bottom: c.h - 8 }} aria-hidden="true">퀴즈 <b>?</b></span>}
        {mutter?.id === c.id && busy !== c.id && <span className={styles.bubble} style={{ bottom: c.h - 4 }}>{mutter.text}</span>}
      </div>
    ))}
  </>;
}
