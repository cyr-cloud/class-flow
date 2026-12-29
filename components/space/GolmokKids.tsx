"use client";

import { useEffect, useRef } from "react";
import { KIDS, kidCell, kidPosition, type Kid } from "@/lib/space/kids";
import styles from "./SpaceRoom.module.css";

// 골목 가게 꼬마(GAME-301). 가게 문 옆에 서서 가끔 웃는다. 표정은 React를 거치지 않고 화면에 바로 적는다.
// 학생 캐릭터(키 119)보다 조금 작게: 몸 키 106
const SIZE = { w: 108, h: 120 };

export default function GolmokKids({ busy, near, left, onVisit }: { /** 문제 창이 열린 가게 */ busy: string | null; /** 내가 가까이 간 꼬마 */ near: string | null; /** 오늘 문제가 남은 가게 */ left: string[]; onVisit: (k: Kid) => void }) {
  const pics = useRef(new Map<string, HTMLSpanElement>());
  useEffect(() => {
    // 움직임 줄이기를 켠 기기에서는 가만히 서 있는다
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const draw = () => { const now = Date.now(); for (const k of KIDS) { const p = pics.current.get(k.id); if (p) p.style.backgroundPosition = kidPosition(kidCell(k, now, near === k.id)); } };
    draw();
    const id = setInterval(draw, 200);
    return () => clearInterval(id);
  }, [near]);
  return <>
    {KIDS.map((k) => (
      <button key={k.id} type="button" className={styles.cat} tabIndex={-1} aria-label={`${k.name}에게 말 걸기`}
        onPointerDown={(e) => e.stopPropagation()} onClick={() => onVisit(k)} style={{ width: SIZE.w, height: SIZE.h, translate: `${k.x}px ${k.y}px`, zIndex: k.y }}>
        <i /><span ref={(e) => { if (e) pics.current.set(k.id, e); else pics.current.delete(k.id); }} className={styles.kidPic} style={{ backgroundImage: `url(/space/golmok/kids/${k.id}.webp)`, backgroundPosition: kidPosition(0) }} />
      </button>
    ))}
    {KIDS.map((k) => (
      <div key={k.id} className={`${styles.tag} ${styles.catTag}`} style={{ translate: `${k.x}px ${k.y}px` }}>
        <span className={styles.name} data-npc="true">{k.name}</span>
        {left.includes(k.id) && busy !== k.id && near !== k.id && <span className={styles.quizMark} style={{ bottom: SIZE.h - 8 }} aria-hidden="true">퀴즈 <b>?</b></span>}
        {near === k.id && busy !== k.id && <span className={`${styles.bubble} ${styles.kidSay}`} style={{ bottom: SIZE.h - 4 }}>{k.hello}</span>}
      </div>
    ))}
  </>;
}
