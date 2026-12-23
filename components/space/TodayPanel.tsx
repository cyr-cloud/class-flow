"use client";

// 오늘 할 일 패널(2026-12-22 사용자 「학생이 오늘 할일 해서 존마다 뭐 남았는지 체크되는거 보여주면 좋겠대」 → 질문지 「화면 옆 오늘 할 일 패널」).
// 존마다 한 줄(다 했으면 ✓), 누르면 그 존에서 오늘 미션이 있는 항목과 n/m이 펼쳐진다. 값은 SpaceRoom이 읽어 둔 /api/space/today.
import { useState } from "react";
import { GUIDE, shownZones, type GuidePlace } from "@/lib/space/guide";
import type { TodayKey, TodayProgress } from "@/lib/space/todayProgress";
import styles from "./SpaceRoom.module.css";

/** 스튜디오는 아직 열린 사람만(creatorOn) — 2026-12-22 「마을에서 크리에이터스튜디오만 안보이는게 맞아?」 */
export function todayZones(today: TodayProgress | null, here: GuidePlace, creatorOn = false, golmokOn = false) {
  if (!today) return [];
  return shownZones(here, { creator: creatorOn, golmok: golmokOn }).map((z) => {
    const items = GUIDE[z.id].flatMap((it) => { const v = it.room ? today[it.room as TodayKey] : undefined; return v ? [{ name: it.name, done: v.done, total: v.total }] : []; });
    return { id: z.id, label: z.label, items, left: items.filter((i) => i.done < i.total).length };
  }).filter((z) => z.items.length);
}

export default function TodayPanel({ today, here, creatorOn, golmokOn, onGuide }: { today: TodayProgress | null; here: GuidePlace; creatorOn: boolean; golmokOn: boolean; onGuide: () => void }) {
  const zones = todayZones(today, here, creatorOn, golmokOn);
  const [open, setOpen] = useState<GuidePlace | null>(here);
  if (!zones.length) return null;
  return (
    <section className={styles.todayPanel} aria-label="오늘 할 일" onPointerDown={(e) => e.stopPropagation()}>
      <b className={styles.todayPanelHead}>📋 오늘 할 일</b>
      <ul>
        {zones.map((z) => (
          <li key={z.id}>
            <button type="button" aria-expanded={open === z.id} onClick={() => setOpen((v) => (v === z.id ? null : z.id))} data-done={!z.left || undefined}>
              <span>{z.left ? "☐" : "☑"}</span><span className={styles.todayZoneName}>{z.label}</span>
              <small data-left={z.left > 0 || undefined}>{z.left ? `${z.items.length - z.left}/${z.items.length}` : "✓"}</small>
            </button>
            {open === z.id && (
              <ul className={styles.todayItems}>
                {z.items.map((i) => (
                  <li key={i.name} data-done={i.done >= i.total || undefined}>
                    <button type="button" onClick={onGuide}><span>{i.name}</span><small>{i.done >= i.total ? "✓" : `${i.done}/${i.total}`}</small></button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
