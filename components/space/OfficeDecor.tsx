"use client";
// 오피스 창밖 시간대와 벽시계(GAME-73, 2026-12-02 사용자 요청 「밤일 땐 밖이 어둡게, 시간 디테일도 맞춰」)
import { useEffect, useState } from "react";
import { OFFICE_CLOCK, OFFICE_WINDOWS } from "@/lib/space/office";
import styles from "./SpaceRoom.module.css";

/** 한국 시각 [시, 분] */
function seoulNow(): [number, number] {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Seoul", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date());
  const v = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  return [v("hour"), v("minute")];
}

export function OfficeDecor() {
  const [time, setTime] = useState<[number, number] | null>(null);
  useEffect(() => {
    const tick = () => setTime(seoulNow());
    const first = setTimeout(tick, 0), t = setInterval(tick, 20000);
    return () => { clearTimeout(first); clearInterval(t); };
  }, []);
  const { x, y, r } = OFFICE_CLOCK;
  return (
    <>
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
