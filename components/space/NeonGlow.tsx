"use client";

import { memo } from "react";
import { GLOW_PAD, GOLMOK, NIGHT_RACK, glowOf, nightRackOn } from "@/lib/space/golmok";
import styles from "./NeonGlow.module.css";

// 골목 야시장 밤 모드의 네온 깜빡임(2026-12-23 사용자 「밤모드에 네온사인이 번쩍이는 효과 추가해주면 좋을거같아」).
// 밤 그림에서 네온 자리만 뽑은 빛 그림(public/space/golmok/glow)을 가게 위에 겹치고, 투명도만 움직인다(CSS만, 타이머 없음).
// 간판(sign)은 가끔 두 번 깜빡이고 지붕 네온관(tube)은 천천히 밝아졌다 어두워진다. 자리마다 시작을 어긋나게 해서 한꺼번에 번쩍이지 않는다.
// 눈부심 안전: 한 간판은 1초에 두 번까지만 깜빡이고, 기기에서 「동작 줄이기」를 켠 사람에게는 움직이지 않는다.
function NeonGlow() {
  return (
    <>
      {GOLMOK.props.map((p, i) => {
        const parts = glowOf(p.kind);
        if (!parts.length) return null;
        const pad = Math.max(p.w, p.h) * GLOW_PAD;
        const box = { left: p.x - p.w / 2 - pad, top: p.y - p.h - pad, width: p.w + pad * 2, height: p.h + pad * 2, zIndex: Math.round(p.y) + 1 }; // 가게 그림보다 한 칸 앞. 같은 값이면 나중에 그린 가게가 빛을 가린다(2026-12-24 「번쩍거리진 않는데?」)
        const wait = -((i * 2.7) % 9);
        // 등불은 깜빡이지 않고 촛불처럼 일렁인다
        const stall = p.kind.startsWith("gm-stall"), lamp = stall || /lamp|cart|wall/.test(p.kind); // 벽화 화면은 넓어서 깜빡이면 눈이 부시다
        return parts.map((part) => {
          const src = `/space/golmok/glow/${p.kind}-${part}.webp`;
          const kind = part === "tube" ? (stall ? "flash" : "tube") : lamp ? "lamp" : "sign";
          const late = kind === "flash" ? -((p.x / 336) * 0.35) % 2.1 : wait; // 노점 줄은 왼쪽부터 차례로 번쩍인다
          return (
            <span key={`${i}${part}`} className={styles.box} style={box} aria-hidden="true">
              {/* 꺼지는 순간: 같은 모양의 어두운 그림이 간판을 덮는다 */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {(kind === "sign" || kind === "flash") && <img className={kind === "sign" ? styles.off : styles.dim} src={src} alt="" draggable={false} style={{ animationDelay: `${late}s` }} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles[kind]} src={src} alt="" draggable={false} style={{ animationDelay: `${late}s` }} />
            </span>
          );
        });
      })}
      {/* 네온 옷 노점(분홍 천막)에 걸린 옷 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {nightRackOn() && GOLMOK.props.filter((p) => p.kind === "gm-stall-pink").map((p) => <img key="rack" src={NIGHT_RACK.src} alt="" aria-hidden="true" draggable={false} style={{ position: "absolute", left: p.x - p.w * 0.348, top: p.y - p.h * 0.577, width: p.w * 0.696, maxWidth: "none", zIndex: Math.round(p.y) + 1, pointerEvents: "none" }} />)}
    </>
  );
}
export default memo(NeonGlow);
