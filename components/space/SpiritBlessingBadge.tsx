"use client";

import { useId, useState } from "react";
import { SPIRIT_EFFECTS, SPIRIT_NAMES, spiritImage, type Spirit } from "@/lib/space/spiritBlessing";
import styles from "./SpaceRoom.module.css";

export default function SpiritBlessingBadge({ spirit, preview }: { spirit: Spirit; preview: boolean }) {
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
        {preview ? "가호 테스트" : "정령의 가호"}
      </button>
      <div id={description} className={styles.spiritTooltip} role="tooltip" hidden={!open}>
        <strong>{SPIRIT_NAMES[spirit]}의 가호</strong>
        <p>{!SPIRIT_EFFECTS[spirit].live ? "추가 예정 · " : preview ? "보유 시 · " : ""}{SPIRIT_EFFECTS[spirit].own}</p>
      </div>
    </div>
  );
}
