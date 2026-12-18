"use client";
// 크리에이터 스튜디오의 뛰어다니는 스태프와 PD(GAME-215).
// 배경 인물이라 말을 걸 수 없고 길을 막지 않는다. 자리는 시계로만 정해(lib/space/creator.ts staffAt) 모두 같은 모습을 본다.
// 매 화면마다 SpaceRoom을 다시 그리지 않도록 이 안에서만 자리를 옮긴다.
import { useEffect, useRef } from "react";
import { CREATOR_PD, CREATOR_STAFF, staffAt } from "@/lib/space/creator";
import styles from "./SpaceRoom.module.css";

export default function StudioStaff({ art }: { art: Record<string, string> }) {
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  useEffect(() => {
    let raf = 0;
    const shown: string[] = [];
    const tick = () => {
      const sec = Date.now() / 1000;
      CREATOR_STAFF.forEach((s, i) => {
        const box = boxes.current[i], img = imgs.current[i];
        if (!box || !img) return;
        const at = staffAt(s, sec);
        box.style.left = `${at.x}px`;
        box.style.top = `${at.y}px`;
        box.style.zIndex = String(Math.round(at.y));
        box.dataset.flip = String(at.flip);
        // 방향이 바뀔 때만 그림을 바꾼다(움직이는 webp가 매번 처음부터 돌지 않게)
        if (shown[i] !== at.img && art[at.img]) { shown[i] = at.img; img.src = art[at.img]; }
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [art]);
  return (
    <>
      {CREATOR_STAFF.map((s, i) => art[`cr-staff-${s.id}-run-side`] && (
        <div key={s.id} ref={(el) => { boxes.current[i] = el; }} className={styles.staff} aria-hidden="true">
          <span className={styles.shadow} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={(el) => { imgs.current[i] = el; }} alt="" draggable={false} />
          <span className={styles.name} data-npc="true">{s.name}</span>
        </div>
      ))}
      {art["cr-pd"] && (
        <div className={styles.staff} aria-hidden="true" style={{ left: CREATOR_PD.x, top: CREATOR_PD.y, zIndex: CREATOR_PD.y }}>
          <span className={styles.shadow} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={art["cr-pd"]} alt="" draggable={false} />
          <span className={styles.name} data-npc="true">{CREATOR_PD.name}</span>
        </div>
      )}
    </>
  );
}
