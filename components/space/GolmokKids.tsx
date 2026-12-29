"use client";

import { useEffect, useRef } from "react";
import { KIDS, KID_ROW, moveKids, type Kid } from "@/lib/space/kids";
import styles from "./SpaceRoom.module.css";

// 골목 가게 꼬마(GAME-301). 자리와 걸음은 고양이처럼 React를 거치지 않고 화면에 바로 적는다.
// 그림 한 장(4칸 × 4줄): 옆으로 뛰기(오른쪽) · 앞으로 · 뒤로 · 웃기
// 학생 캐릭터(키 119)보다 조금 작게: 몸 키 106
const SIZE = { w: 108, h: 120 };

export default function GolmokKids({ busy, near, left, onVisit }: { /** 문제 창이 열린 가게 */ busy: string | null; /** 내가 가까이 간 꼬마 */ near: string | null; /** 오늘 문제가 남은 가게 */ left: string[]; onVisit: (k: Kid) => void }) {
  const bodies = useRef(new Map<string, HTMLButtonElement>()), tags = useRef(new Map<string, HTMLDivElement>()), stop = useRef({ busy, near });
  useEffect(() => { stop.current = { busy, near }; }, [busy, near]);
  useEffect(() => {
    let id = 0;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const draw = () => {
      const now = Date.now();
      // 움직임 줄이기를 켠 기기에서는 처음 자리에 서서 웃는다
      if (!calm) moveKids(now, stop.current.busy, stop.current.near);
      for (const k of KIDS) {
        const b = bodies.current.get(k.id), t = tags.current.get(k.id);
        if (!b || !t) continue;
        const cell = calm ? 0 : Math.floor(now / (k.pose === "laugh" ? 320 : 110)) % 4;
        b.style.translate = t.style.translate = `${k.x}px ${k.y}px`;
        b.style.zIndex = String(k.y);
        const pic = b.lastElementChild as HTMLElement;
        pic.style.backgroundPosition = `${cell * 100 / 3}% ${KID_ROW[k.pose] * 100 / 3}%`;
        pic.style.scale = k.left ? "-1 1" : "1 1";
      }
      if (!calm) id = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, []);
  return <>
    {KIDS.map((k) => (
      <button key={k.id} ref={(e) => { if (e) bodies.current.set(k.id, e); else bodies.current.delete(k.id); }} type="button" className={styles.cat} tabIndex={-1} aria-label={`${k.name}에게 말 걸기`}
        onPointerDown={(e) => e.stopPropagation()} onClick={() => onVisit(k)} style={{ width: SIZE.w, height: SIZE.h }}>
        <i /><span className={styles.kidPic} style={{ backgroundImage: `url(/space/golmok/kids/${k.id}.webp)` }} />
      </button>
    ))}
    {KIDS.map((k) => (
      <div key={k.id} ref={(e) => { if (e) tags.current.set(k.id, e); else tags.current.delete(k.id); }} className={`${styles.tag} ${styles.catTag}`}>
        <span className={styles.name} data-npc="true">{k.name}</span>
        {left.includes(k.id) && busy !== k.id && near !== k.id && <span className={styles.quizMark} style={{ bottom: SIZE.h - 8 }} aria-hidden="true">퀴즈 <b>?</b></span>}
        {near === k.id && busy !== k.id && <span className={`${styles.bubble} ${styles.kidSay}`} style={{ bottom: SIZE.h - 4 }}>{k.hello}</span>}
      </div>
    ))}
  </>;
}
