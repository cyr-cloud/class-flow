"use client";

// 골목 가로등에 켜진 불(GAME-360). 낮 그림 위에만 얹는다. 야시장 밤 모드에서는 NeonGlow가 모두 켠다
import { memo } from "react";
import { LAMPS } from "@/lib/space/golmokHall";
import styles from "./LampLights.module.css";

function LampLights({ lit }: { lit: number }) {
  return <>{LAMPS.slice(0, lit).map((p, i) => <span key={p.x + p.y} className={styles.glow} aria-hidden="true" style={{ left: p.x, top: p.y - p.h * 0.84, zIndex: Math.round(p.y) + 1, animationDelay: `${-i * 0.6}s` }} />)}</>;
}
export default memo(LampLights);
