"use client";

import { useEffect, useId, useState } from "react";
import { SPIRIT_NAMES, spiritEffect, spiritImage, spiritStars, toStar, type ReceivedSpirit, type Spirit } from "@/lib/space/spiritBlessing";
import SpiritStarList from "./SpiritStarList";
import styles from "./SpaceRoom.module.css";

/** 내 가호 + 받은 가호(GAME-166h, 1시간). 받은 것은 남은 분을 보여 준다 */
export default function SpiritBlessingBadge({ spirit, stars, preview, received }: { spirit: Spirit | null; /** 같은 속성 신수의 각성 ★(GAME-303) */ stars?: number | null; preview: boolean; received: ReceivedSpirit[] }) {
  const description = useId();
  const [open, setOpen] = useState(false);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!received.length) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 20_000);
    return () => window.clearInterval(id);
  }, [received.length]);
  const live = received.filter((r) => Date.parse(r.expiresAt) > now && r.element !== spirit);
  const icon = spirit ?? live[0]?.element;
  if (!icon) return null;

  return (
    <div className={styles.spiritBadge}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse" && !event.currentTarget.matches(":has(:focus-visible)")) setOpen(false); }}>
      <button type="button" className={styles.spiritBadgeButton} aria-label={`정령의 가호 · ${[spirit, ...live.map((r) => r.element)].filter(Boolean).map((s) => SPIRIT_NAMES[s as Spirit]).join(", ")}`}
        aria-describedby={description} aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setOpen(true); }}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "Escape" || event.key === " " || event.key === "Enter") event.stopPropagation();
        }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spiritImage(icon)} alt="" width={22} height={22} />
        {preview ? "가호 테스트" : "정령의 가호"}
        {live.length > 0 && <span aria-hidden="true">+{live.length}</span>}
      </button>
      <div id={description} className={styles.spiritTooltip} role="tooltip" hidden={!open}>
        {spirit && <>
          <strong>{SPIRIT_NAMES[spirit]}의 가호 {spiritStars(toStar(stars))}</strong>
          {preview && <p>테스트 · 실제 효과는 보유 가호 기준</p>}
          <SpiritStarList element={spirit} star={toStar(stars)} how={toStar(stars) < 3} />
        </>}
        {live.map((r) => (
          <div key={r.element}>
            <strong>{SPIRIT_NAMES[r.element]}의 가호 {spiritStars(toStar(r.stars))} · 받음</strong>
            <p>{r.from}님이 나눠줬어요 · {Math.max(1, Math.ceil((Date.parse(r.expiresAt) - now) / 60_000))}분 남음<br />{spiritEffect(r.element, toStar(r.stars))}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
