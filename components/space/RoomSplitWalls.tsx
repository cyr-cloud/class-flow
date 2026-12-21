"use client";

// 방 사이 낮은 벽(2026-12-21 방 나누기). 윗면은 크림색에 들보 테두리, 앞면은 그 집 벽지(바닥 · 벽지는 집에 하나).
// 세로 벽은 32px씩 잘라 조각마다 발 줄(y) 순서로 그린다: 벽 옆에 선 사람보다 아래(앞) 조각은 사람 앞에, 위(뒤) 조각은 뒤에 온다.
import { SPLIT_FACE, roomWalls } from "@/lib/space/houseRoom";
import type { HouseGrade } from "@/lib/space/houses";

const CAP = "#f3e8da";
const SLICE = 32;

export default function RoomSplitWalls({ grade, wall, trim }: { grade: HouseGrade; wall: string; trim: string }) {
  const parts: React.ReactNode[] = [];
  const face = (key: string, left: number, width: number, bottom: number) => (
    <div key={key} aria-hidden="true" style={{ position: "absolute", left, top: bottom - SPLIT_FACE, width, height: SPLIT_FACE, zIndex: Math.round(bottom),
      backgroundImage: `linear-gradient(180deg, rgba(0,0,0,0) 70%, rgba(40,22,10,.25)), url("${wall}")`, backgroundSize: "100% 100%, auto 260px", backgroundPosition: "0 0, center bottom",
      border: `3px solid ${trim}`, borderTop: "none", boxSizing: "border-box", pointerEvents: "none" }} />
  );
  roomWalls(grade).forEach((w, i) => {
    const width = w.right - w.left;
    if (w.dir === "v") {
      for (let y = w.top; y < w.bottom; y += SLICE) {
        const y1 = Math.min(w.bottom, y + SLICE);
        parts.push(<div key={`v${i}-${y}`} aria-hidden="true" style={{ position: "absolute", left: w.left, top: y - SPLIT_FACE, width, height: y1 - y, zIndex: Math.round(y1),
          background: CAP, borderLeft: `3px solid ${trim}`, borderRight: `3px solid ${trim}`, borderTop: y === w.top ? `3px solid ${trim}` : "none", boxSizing: "border-box", pointerEvents: "none" }} />);
      }
      parts.push(face(`vf${i}`, w.left, width, w.bottom));
    } else {
      parts.push(<div key={`h${i}`} aria-hidden="true" style={{ position: "absolute", left: w.left, top: w.top - SPLIT_FACE, width, height: w.bottom - w.top, zIndex: Math.round(w.bottom),
        background: CAP, border: `3px solid ${trim}`, borderBottom: "none", boxSizing: "border-box", pointerEvents: "none" }} />);
      parts.push(face(`hf${i}`, w.left, width, w.bottom));
    }
  });
  return <>{parts}</>;
}
