"use client";
// 크리에이터 스튜디오의 뛰어다니는 스태프와 PD(GAME-215).
// 배경 인물이라 말을 걸 수 없고 길을 막지 않는다. 자리는 시계로만 정해(lib/space/creator.ts staffAt) 모두 같은 모습을 본다.
// 매 화면마다 SpaceRoom을 다시 그리지 않도록 이 안에서만 자리를 옮긴다.
import { useEffect, useRef } from "react";
import { CREATOR_PD, CREATOR_STAFF, STAFF_HIT_FACES, staffAt } from "@/lib/space/creator";
import type { Spot } from "@/lib/space/world";

/** 6번(툭 치기)이 스튜디오에서 나가면 SpaceRoom이 이 이름으로 친 사람 자리를 알린다 */
export const STAFF_PUNCH = "studio:punch";
/** 맞은 스태프는 잠깐 멈춰 머리 위로 별이 돈다(2026-12-19 사용자 「6으로 치면 머리에 스핀 돌면서 멈추게」 「잠시동안만」) */
const STUN_SEC = 2.5, REACH = 220;
import styles from "./SpaceRoom.module.css";

export default function StudioStaff({ art }: { art: Record<string, string> }) {
  const boxes = useRef<(HTMLDivElement | null)[]>([]);
  const imgs = useRef<(HTMLImageElement | null)[]>([]);
  useEffect(() => {
    let raf = 0;
    const shown: string[] = [];
    // 멈춘 동안의 시간만큼 늦게 출발해서, 풀리면 멈췄던 자리부터 다시 뛴다
    const lag = CREATOR_STAFF.map(() => 0);
    const stun: ({ until: number; at: ReturnType<typeof staffAt>; face: string } | null)[] = CREATOR_STAFF.map(() => null);
    // 맞을 때마다 주저앉는 표정이 울기 → 놀라기 → 눈 X자 차례로 돈다(GAME-248)
    const hits = CREATOR_STAFF.map(() => 0);
    const onPunch = (e: Event) => {
      const p = (e as CustomEvent<Spot>).detail, sec = Date.now() / 1000;
      CREATOR_STAFF.forEach((s, i) => {
        if (stun[i]) return;
        const at = staffAt(s, sec - lag[i]);
        if (Math.hypot(at.x - p.x, at.y - p.y) < REACH) { stun[i] = { until: sec + STUN_SEC, at, face: STAFF_HIT_FACES[hits[i]++ % STAFF_HIT_FACES.length] }; lag[i] += STUN_SEC; }
      });
    };
    window.addEventListener(STAFF_PUNCH, onPunch);
    const tick = () => {
      const sec = Date.now() / 1000;
      CREATOR_STAFF.forEach((s, i) => {
        const box = boxes.current[i], img = imgs.current[i];
        if (!box || !img) return;
        if (stun[i] && sec >= stun[i]!.until) stun[i] = null;
        const st = stun[i];
        box.dataset.stun = String(!!st);
        // 멈춘 동안은 주저앉은 그림(앞을 본다). 그림이 아직 없으면 걷는 그림으로(뛰는 다리가 멈춘 채 허우적대지 않게)
        const hit = st && art[`cr-staff-${s.id}-hit-${st.face}`] ? `cr-staff-${s.id}-hit-${st.face}` : null;
        box.dataset.hit = String(!!hit);
        const at = st ? { ...st.at, img: hit ?? st.at.img.replace('-run-', '-walk-'), flip: hit ? false : st.at.flip } : staffAt(s, sec - lag[i]);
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
    return () => { cancelAnimationFrame(raf); window.removeEventListener(STAFF_PUNCH, onPunch); };
  }, [art]);
  return (
    <>
      {CREATOR_STAFF.map((s, i) => art[`cr-staff-${s.id}-run-side`] && (
        <div key={s.id} ref={(el) => { boxes.current[i] = el; }} className={styles.staff} aria-hidden="true">
          <span className={styles.shadow} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={(el) => { imgs.current[i] = el; }} alt="" draggable={false} />
          <span className={styles.dizzy}><span>⭐</span><span>💫</span><span>⭐</span></span>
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
