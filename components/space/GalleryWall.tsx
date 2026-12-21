"use client";

// AI 갤러리 벽에 출품작 걸기(2026-12-22 사용자 「작품 출품하면 하나씩 실제로 여기에 걸렸음 좋겠어, 최근거 위주로」).
// 스튜디오 벽 그림(cr-gallery)의 액자 11개 안쪽에 이번 달 출품작을 최신 순으로 건다. 가운데 큰 액자가 가장 최근 작품이고,
// 바깥쪽으로 갈수록 오래된 작품. 이번 달 작품이 모자라면 지난달 1~3등을 채운다.
// 스튜디오에 들어올 때 한 번, AI 갤러리 창을 닫을 때 한 번 읽는다(주기적으로 부르지 않는다 — 메모리 no-polling-heavy-rpc).
// 액자를 누르면 AI 갤러리 창이 열린다.

import { useEffect, useState } from "react";
import type { AiGalleryState } from "@/lib/space/aiGallery";

/** 벽 그림(원본 1463×253)에서 잰 액자 안쪽(원본 픽셀). 마을에서는 3164×547로 그려지고 발밑 가운데가 (2700, 689) */
const SRC_W = 1463;
const FRAMES: [number, number, number, number][] = [
  [142, 121, 77, 56], [262, 105, 65, 88], [372, 119, 53, 59], [465, 120, 60, 58], [600, 131, 35, 55], [675, 101, 116, 101],
  [830, 131, 36, 55], [940, 120, 62, 59], [1042, 117, 53, 61], [1140, 106, 65, 88], [1251, 121, 71, 57],
];
/** 거는 순서: 가운데 큰 액자 → 바로 옆 → 바깥쪽 */
const ORDER = [5, 4, 6, 3, 7, 2, 8, 1, 9, 0, 10];

export default function GalleryWall({ prop, version, onOpen }: { prop: { x: number; y: number; w: number; h: number }; version: number; onOpen: () => void }) {
  const [art, setArt] = useState<{ url: string; caption: string }[]>([]);
  useEffect(() => {
    let alive = true;
    fetch("/api/space/aigallery", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "state" }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { gallery?: AiGalleryState } | null) => {
        const g = d?.gallery;
        if (!alive || !g) return;
        const now = g.entries.filter((e) => e.status === "visible").map((e) => ({ url: e.url, caption: e.caption }));
        const past = (g.last?.ranks ?? []).flatMap((r) => (r.url ? [{ url: r.url, caption: r.caption }] : []));
        setArt([...now, ...past].slice(0, FRAMES.length));
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [version]);
  if (!art.length) return null;
  const s = prop.w / SRC_W, left = prop.x - prop.w / 2, top = prop.y - prop.h;
  return (
    <>
      {art.map((a, i) => {
        const [x, y, w, h] = FRAMES[ORDER[i]];
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={a.url} src={a.url} alt={a.caption || "AI 갤러리 출품작"} title={a.caption || "AI 갤러리 출품작"} draggable={false}
            onPointerDown={(e) => e.stopPropagation()} onClick={onOpen}
            style={{ position: "absolute", left: left + x * s, top: top + y * s, width: w * s, height: h * s, objectFit: "cover", objectPosition: "center 25%", zIndex: Math.round(prop.y) + 1,
              cursor: "pointer", boxShadow: "inset 0 0 0 2px #0002", borderRadius: 2 }} />
        );
      })}
    </>
  );
}
