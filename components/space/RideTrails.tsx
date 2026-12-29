"use client";

// 탈것이 지나간 흔적(GAME-307): 붕어빵 썰매는 팥앙금, 구름은 구름 조각, 스쿠터는 매연. 마을 땅 좌표 위에 그림을 잠깐 놓았다가 치운다.
// 휴대폰에서 느려지지 않게 한 번에 놓는 수를 정해 두고, 움직임 줄이기를 켠 사람에게는 보이지 않는다.
import { useEffect, useRef } from "react";
import { parsePetTag, RIDE_SEAT } from "@/lib/space/pets";
import { isVehicle, TRAILS, type VehicleId } from "@/lib/space/vehicles";

interface Rider { x: number; y: number; left?: boolean; go?: boolean; walk?: boolean; sit?: boolean; focus?: unknown; pet?: string; place?: string }

export default function RideTrails({ people, place, art }: { people: () => Iterable<[string, Rider]>; place: string; /** 시험 화면용 */ art?: string }) {
  const layer = useRef<HTMLDivElement>(null);
  const read = useRef(people);
  useEffect(() => { read.current = people; });
  useEffect(() => {
    const box = layer.current;
    if (!box || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const most = matchMedia("(pointer: coarse)").matches ? 14 : 48, last = new Map<string, { at: number; x: number; y: number }>();
    const drop = (id: VehicleId, p: Rider) => {
      const t = TRAILS[id], w = RIDE_SEAT[id].w, dir = p.left ? -1 : 1, img = document.createElement("img"), s = t.size * (0.8 + Math.random() * 0.4);
      img.src = (art ?? "") + t.pics[Math.floor(Math.random() * t.pics.length)]; img.alt = ""; img.draggable = false;
      const x = p.x + dir * t.back * w + (Math.random() - 0.5) * 22, y0 = p.y - t.up * w + (Math.random() - 0.5) * (t.kind === "float" ? 60 : 12), y1 = p.y + (Math.random() - 0.5) * 16;
      img.style.cssText = `position:absolute;left:${x - s / 2}px;top:${(t.kind === "drop" ? y1 : y0) - s / 2}px;width:${s}px;max-width:none;pointer-events:none;z-index:${Math.round(p.y) - 1};opacity:0`;
      box.append(img);
      const a = t.kind === "drop"
        ? img.animate([{ translate: `0 ${y0 - y1}px`, scale: "0.55", opacity: 1, easing: "ease-in" }, { translate: "0 0", scale: "1.12 0.85", opacity: 1, offset: 0.12 }, { translate: "0 0", scale: "1", opacity: 1, offset: 0.65 }, { translate: "0 0", scale: "1", opacity: 0 }], t.life)
        : t.kind === "float"
          ? img.animate([{ translate: "0 0", scale: "1", opacity: 0.95 }, { translate: `${-dir * 34}px ${-26 + Math.random() * 40}px`, scale: "0.55", opacity: 0 }], { duration: t.life, easing: "ease-out" })
          : img.animate([{ translate: "0 0", scale: "0.35", opacity: 0.9 }, { translate: `${-dir * 26}px ${-46 - Math.random() * 30}px`, scale: "1.35", opacity: 0 }], { duration: t.life, easing: "ease-out" });
      a.onfinish = a.oncancel = () => img.remove();
    };
    const timer = setInterval(() => {
      if (document.hidden) return;
      const now = performance.now(), seen = new Set<string>();
      for (const [pid, p] of read.current()) {
        const id = parsePetTag(p.pet)?.id;
        if (!isVehicle(id) || p.walk || p.sit || p.focus || (p.place ?? place) !== place) continue;
        seen.add(pid);
        const was = last.get(pid);
        if (!was) { last.set(pid, { at: now, x: p.x, y: p.y }); continue; }
        const moved = Math.hypot(p.x - was.x, p.y - was.y);
        if (now - was.at < TRAILS[id].every || moved < 14) continue;
        last.set(pid, { at: now, x: p.x, y: p.y });
        if (moved < 600 && box.childElementCount < most) drop(id, p); // 순간 이동한 자리에는 남기지 않는다
      }
      for (const pid of last.keys()) if (!seen.has(pid)) last.delete(pid);
    }, 60);
    return () => { clearInterval(timer); box.replaceChildren(); };
  }, [place, art]);
  return <div ref={layer} aria-hidden="true" style={{ display: "contents" }} />;
}
