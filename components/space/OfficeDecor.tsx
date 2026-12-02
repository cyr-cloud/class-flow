"use client";
// 오피스 창밖 시간대와 벽시계(GAME-73, 2026-12-02 사용자 요청 「밤일 땐 밖이 어둡게, 시간 디테일도 맞춰」)
import { useEffect, useState } from "react";
import { OFFICE_CLOCK, OFFICE_GLASS, OFFICE_LIGHTS, OFFICE_MEET_DOOR, OFFICE_RUGS, OFFICE_WINDOWS } from "@/lib/space/office";
import styles from "./SpaceRoom.module.css";

/** 한국 시각 [시, 분] */
function seoulNow(): [number, number] {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const v = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return [v("hour"), v("minute")];
}

export function OfficeDecor({ rug }: { rug?: string }) {
  const [time, setTime] = useState<[number, number] | null>(null);
  useEffect(() => {
    const tick = () => setTime(seoulNow());
    const first = setTimeout(tick, 0), t = setInterval(tick, 20000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const { x, y, r } = OFFICE_CLOCK;
  return (
    <>
      {/* 바닥 러그와 천장 조명이 바닥에 비친 빛(부품보다 아래) */}
      {rug && OFFICE_RUGS.map((r, i) => <div key={`rug${i}`} className={styles.rug} style={{ left: r.left, top: r.top, width: r.right - r.left, height: r.bottom - r.top, backgroundImage: `url("${rug}")` }} />)}
      {OFFICE_LIGHTS.map((l, i) => <div key={`light${i}`} className={styles.glow} style={{ left: l.x - 420, top: l.y - 200, width: 840, height: 400 }} />)}
      {/* 회의실: 옆벽·앞벽을 유리판으로 채워 막힌 벽으로 보이게, 입구 틈에는 매트 */}
      {OFFICE_GLASS.map((g, i) => <div key={`glass${i}`} className={styles.glass} data-side={g.side} style={{ left: g.left, top: g.top, width: g.right - g.left, height: g.bottom - g.top, zIndex: g.bottom }} />)}
      <div className={styles.meetDoor} style={{ left: OFFICE_MEET_DOOR.left, top: OFFICE_MEET_DOOR.top, width: OFFICE_MEET_DOOR.right - OFFICE_MEET_DOOR.left, height: OFFICE_MEET_DOOR.bottom - OFFICE_MEET_DOOR.top }}><span>회의실 입구</span></div>
      {/* 창밖: 바깥 풍경에만 시간대 색. 사무실 안 조명은 그대로 */}
      {OFFICE_WINDOWS.map((w, i) => <div key={i} className={styles.pane} style={{ left: w.left, top: w.top, width: w.right - w.left, height: w.bottom - w.top }} />)}
      {time && (
        <div className={styles.clock} aria-label={`지금 ${time[0]}시 ${time[1]}분`} style={{ left: x - r, top: y - r, width: r * 2, height: r * 2 }}>
          <i data-hand="hour" style={{ transform: `rotate(${(time[0] % 12) * 30 + time[1] / 2}deg)` }} />
          <i data-hand="minute" style={{ transform: `rotate(${time[1] * 6}deg)` }} />
        </div>
      )}
    </>
  );
}
