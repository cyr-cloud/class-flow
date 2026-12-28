"use client";

// 오늘 할 일 패널(2026-12-22 사용자 「학생이 오늘 할일 해서 존마다 뭐 남았는지 체크되는거 보여주면 좋겠대」 → 질문지 「화면 옆 오늘 할 일 패널」).
// 지금 있는 존의 미션과 n/m만 펼치고 다른 존은 한 줄로 접는다(GAME-300). 값은 SpaceRoom이 읽어 둔 /api/space/today.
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

/** 지금 있는 존 미션만 펼치고, 다른 존은 「다른 존 남은 미션 n개」 한 줄로 접는다
 *  (2026-12-28 사용자 「해당 존 미션만 보이게 해줘」 → 질문지 「한 줄로 접기」 · 「지금 존만」, GAME-300) */
export default function TodayPanel({ today, here, creatorOn, golmokOn, onGuide }: { today: TodayProgress | null; here: GuidePlace; creatorOn: boolean; golmokOn: boolean; onGuide: () => void }) {
  const zones = todayZones(today, here, creatorOn, golmokOn);
  if (!zones.length) return null;
  const mine = zones.find((z) => z.id === here);
  const othersLeft = zones.filter((z) => z.id !== here).reduce((n, z) => n + z.left, 0);
  return (
    <section className={styles.todayPanel} aria-label="오늘 할 일" onPointerDown={(e) => e.stopPropagation()}>
      <b className={styles.todayPanelHead}>📋 오늘 할 일</b>
      <ul>
        {mine ? (
          <li>
            <button type="button" onClick={onGuide} data-done={!mine.left || undefined}>
              <span>{mine.left ? "☐" : "☑"}</span><span className={styles.todayZoneName}>{mine.label}</span>
              <small data-left={mine.left > 0 || undefined}>{mine.left ? `${mine.items.length - mine.left}/${mine.items.length}` : "✓"}</small>
            </button>
            <ul className={styles.todayItems}>
              {mine.items.map((i) => (
                <li key={i.name} data-done={i.done >= i.total || undefined}>
                  <button type="button" onClick={onGuide}><span>{i.name}</span><small>{i.done >= i.total ? "✓" : `${i.done}/${i.total}`}</small></button>
                </li>
              ))}
            </ul>
          </li>
        ) : (
          <li className={styles.todayNone}>이 존엔 오늘 미션이 없어요</li>
        )}
        {othersLeft > 0 && (
          <li className={styles.todayOthers}>
            <button type="button" onClick={onGuide} title="존마다 할 거리 보기"><span>다른 존 남은 미션</span><small data-left>{othersLeft}개 ▸</small></button>
          </li>
        )}
      </ul>
    </section>
  );
}
