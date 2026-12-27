"use client";

import { memo, useEffect, useRef } from "react";
import { VILLAGE, WORLD } from "@/lib/space/world";
import type { Daytime } from "@/lib/space/daytime";
import styles from "./SpaceRoom.module.css";

// 마을 시간대 덧칠(GAME-75). 등불 둘레는 빛을 얹지 않고 어두운 막 자체를 지운다
// (2026-12-23 사용자 「빛을 덧칠하지말고 차라리 캄캄한 필터를 지우는건 어때」). 지운 자리는 원래 그림 색 그대로 보인다.
// 부드러운 얼룩뿐이라 1/8 크기로 한 번만 그리고 늘려 쓴다.
const COLOR: Partial<Record<Daytime, string>> = { morning: "#fff1e6", evening: "#ffcfa8", night: "#5d6b8f" };
// 휴대폰(GAME-293)은 섞기(multiply) 없이 비슷한 색을 옅게 덮는다. 섞기는 마을 전체를 한 번 더 그려야 해서 메모리를 많이 쓴다
const LIGHT: Partial<Record<Daytime, string>> = { morning: "rgba(255,214,180,0.08)", evening: "rgba(214,120,52,0.2)", night: "rgba(16,24,58,0.56)" };
const PHONE = "(pointer: coarse), (max-width: 700px)"; // SpaceRoom.module.css 맨 아래 규칙과 같은 조건
const STEP = 8;
/** 마을 밖으로 삐져나온 나무까지 덮는 여유 */
const DUSK_PAD = 160;

function Dusk({ phase }: { phase: Daytime }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = WORLD.width + DUSK_PAD * 2, h = WORLD.height + DUSK_PAD * 2, color = COLOR[phase];
  useEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.setTransform(1 / STEP, 0, 0, 1 / STEP, DUSK_PAD / STEP, DUSK_PAD / STEP);
    g.globalCompositeOperation = "source-over";
    g.clearRect(-DUSK_PAD, -DUSK_PAD, w, h);
    if (!color) return;
    const fill = matchMedia(PHONE).matches ? LIGHT[phase] ?? color : color;
    g.fillStyle = fill;
    g.fillRect(-DUSK_PAD, -DUSK_PAD, w, h);
    if (phase === "morning") return;
    g.globalCompositeOperation = "destination-out";
    const deep = phase === "night" ? 1 : 0.5; // 저녁은 절반만 걷는다(다 걷으면 노을 속에서 희게 뜬다)
    const hole = (x: number, y: number, rx: number, ry: number, a = 1) => {
      g.save(); g.translate(x, y); g.scale(rx, ry);
      const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (const [at, k] of [[0, 1], [0.35, 0.92], [0.6, 0.6], [0.8, 0.22], [1, 0]]) r.addColorStop(at, `rgba(0,0,0,${k * a * deep})`);
      g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
    };
    for (const p of VILLAGE.props) {
      if (p.kind === "lamp" || p.kind === "xmaslamp") { hole(p.x, p.y - p.h * 0.8, 180, 180); hole(p.x, p.y - 10, 260, 140, 0.85); }
      else if (p.kind === "xmastree") hole(p.x, p.y - p.h * 0.45, p.w * 0.85, p.h * 0.68);
    }
  }, [phase, color, w, h]);
  return <canvas ref={ref} className={styles.dusk} aria-hidden="true" width={Math.ceil(w / STEP)} height={Math.ceil(h / STEP)} style={{ left: -DUSK_PAD, top: -DUSK_PAD, width: w, height: h }} />;
}
export default memo(Dusk);
