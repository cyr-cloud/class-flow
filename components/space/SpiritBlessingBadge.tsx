"use client";

import { useId, useState } from "react";
import { SPIRIT_NAMES, spiritImage, type Spirit } from "@/lib/space/spiritBlessing";
import styles from "./SpaceRoom.module.css";

const BLESSING_EFFECTS: Record<Spirit, string> = {
  wood: "집중할 때 경험치와 드래곤 성장치가 더 쌓여요.",
  fire: "퀴즈를 연속으로 맞히면 보너스가 더 커져요. 불 흔적을 지나면 잠깐 빨리 달릴 수 있어요.",
  earth: "퀴즈를 틀려도 연속 정답 기록을 지켜 줘요. 바위 쉼터에 앉으면 집중 보너스를 받아요.",
  metal: "퀴즈에서 부족한 주제를 알려 줘요. 쇠 결정 근처에서는 객관식 오답 보기 하나를 지울 수 있어요.",
  water: "틀린 퀴즈를 한 번 더 풀 수 있어요.",
};

export default function SpiritBlessingBadge({ spirit }: { spirit: Spirit }) {
  const description = useId();
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.spiritBadge}
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setOpen(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse" && !event.currentTarget.matches(":has(:focus-visible)")) setOpen(false); }}>
      <button type="button" className={styles.spiritBadgeButton} aria-label={`정령의 가호 · ${SPIRIT_NAMES[spirit]}`}
        aria-describedby={description} aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setOpen(true); }}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
          if (event.key === "Escape" || event.key === " " || event.key === "Enter") event.stopPropagation();
        }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spiritImage(spirit)} alt="" width={22} height={22} />
        정령의 가호
      </button>
      <div id={description} className={styles.spiritTooltip} role="tooltip" hidden={!open}>
        <strong>{SPIRIT_NAMES[spirit]}의 가호</strong>
        <p>추가 예정 · {BLESSING_EFFECTS[spirit]}</p>
      </div>
    </div>
  );
}
