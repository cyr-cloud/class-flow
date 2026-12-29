"use client";
// 집 안에 놓인 가구(GAME-212 2단계). 누구에게나 보이고, 집주인이 꾸미기를 켜면 끌어서 옮긴다.
// 자리는 가구 바닥 가운데. 바닥 가구는 발 줄(y)대로 사람과 앞뒤가 섞이고, 깔개 · 벽 장식은 늘 사람 뒤다.
// 친구 자리(방석 · 친구 집 · 둥지 · 제단)에는 집주인이 고른 드래곤 · 신수가 와 있다(사용자 「놓으면 내 펫이 와 있게」).
import { seenRect } from "@/lib/space/zoom";
import { Fragment, useRef, useState } from "react";
import { LIE_SPOTS, PET_SPOTS, furnitureOf, furnitureSrc } from "@/lib/space/furniture";
import { ADULT_STAGE, parsePetTag, petImage } from "@/lib/space/pets";
import { clampPlace, furnitureZ, restingOn, type RoomDecor } from "@/lib/space/roomDecor";
import styles from "./Decor.module.css";

/** 표시 값(mars3)의 서 있는 그림 */
export const petStand = (art: Record<string, string>, tag: string | null): string | null => {
  const t = parsePetTag(tag ?? undefined);
  return (t && petImage(art, "stand", t.id, Math.min(t.stage, ADULT_STAGE))) || null;
};

export default function RoomFurniture({ decor, art, edit, picked, onPick, onMove, onCall, yard = [] }: {
  decor: RoomDecor; art: Record<string, string>; edit: boolean; picked: number | null;
  onPick: (id: number | null) => void; onMove: (moves: { id: number; x: number; y: number }[]) => void;
  /** 집주인이 꾸미기 밖에서 친구 자리를 누르면(친구 부르기 창) */ onCall?: (id: number) => void;
  /** 마당에 나와 있는 친구(표시 값). 같은 친구는 집 안에 또 그리지 않는다 */ yard?: (string | null)[];
}) {
  const [drag, setDrag] = useState<{ id: number; x: number; y: number } | null>(null);
  const from = useRef<{ id: number; px: number; py: number; x: number; y: number; scale: number; moved: boolean } | null>(null);

  // 상판 가구를 끌면 그 위에 올려 둔 물건도 같이 움직인다
  const dragged = drag ? decor.items.find((i) => i.id === drag.id) : null;
  const carried = (p: { id: number }) => { const on = dragged ? restingOn(p as never, decor.items) : null; return on && dragged && on.id === dragged.id; };
  const placeOf = (p: (typeof decor.items)[number]) => drag?.id === p.id ? { x: drag.x, y: drag.y } : dragged && drag && carried(p) ? { x: p.x + drag.x - dragged.x, y: p.y + drag.y - dragged.y } : p;
  return <>
    {decor.items.map((p) => {
      const f = furnitureOf(p.item);
      if (!f) return null;
      const at = placeOf(p);
      // 상판 위 물건은 그 가구 바로 앞에 그린다(아니면 발 줄이 위라 상판 뒤로 숨는다)
      const on = restingOn({ ...p, ...at }, decor.items.map((i) => (i.id === p.id ? i : { ...i, ...placeOf(i) })));
      const z = furnitureZ(f, at.y, on);
      const spot = PET_SPOTS[p.item], pet = spot && !(p.pet && yard.includes(p.pet)) ? petStand(art, p.pet) : null;
      const callable = !edit && !!spot && !!onCall;
      return (
        <Fragment key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.piece} data-edit={edit || undefined} data-call={callable || undefined}
            onClick={callable ? (e) => { e.stopPropagation(); onCall!(p.id); } : undefined} data-picked={(edit && picked === p.id) || undefined} src={furnitureSrc(f.id)} alt={edit ? f.name : ""} draggable={false}
            style={{ left: at.x - f.w / 2, top: at.y - f.h, width: f.w, height: f.h, zIndex: z }}
            onPointerDown={edit ? (e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              const world = e.currentTarget.parentElement;
              // 마을 판은 화면에 맞춰 줄여 그리므로(0.5배 등) 손가락이 간 만큼을 판의 길이로 바꾼다
              const scale = world && world.offsetWidth ? seenRect(world).width / world.offsetWidth : 1;
              from.current = { id: p.id, px: e.clientX, py: e.clientY, x: p.x, y: p.y, scale: scale || 1, moved: false };
              e.currentTarget.setPointerCapture(e.pointerId);
            } : undefined}
            onPointerMove={edit ? (e) => {
              const s = from.current;
              if (!s || s.id !== p.id) return;
              const dx = (e.clientX - s.px) / s.scale, dy = (e.clientY - s.py) / s.scale;
              if (!s.moved && Math.hypot(dx, dy) < 6) return;
              s.moved = true;
              setDrag({ id: p.id, ...clampPlace(f, decor.grade, s.x + dx, s.y + dy, decor.items, p.id) });
            } : undefined}
            onPointerUp={edit ? () => {
              const s = from.current;
              from.current = null;
              if (!s || s.id !== p.id) return;
              if (s.moved && drag?.id === p.id) onMove([{ id: p.id, x: drag.x, y: drag.y }, ...decor.items.filter((i) => i.id !== p.id && restingOn(i, decor.items)?.id === p.id).map((i) => ({ id: i.id, x: i.x + drag.x - p.x, y: i.y + drag.y - p.y }))]);
              else onPick(picked === p.id ? null : p.id);
              setDrag(null);
            } : undefined}
            onPointerCancel={edit ? () => { from.current = null; setDrag(null); } : undefined} />
          {/* 누운 사람(자리 발 줄 +2) 앞에 이불 띠를 한 번 더 그린다. 아무도 없으면 같은 그림이 겹쳐 티가 안 난다 */}
          {/* 고르거나 끄는 중인 침대는 빛나는 테두리가 가리지 않게 띠를 빼 둔다 */}
          {!(edit && picked === p.id) && drag?.id !== p.id && (LIE_SPOTS[p.item] ?? []).map((s, k) => (
            <Fragment key={k}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.cover} src={furnitureSrc(f.id)} alt="" draggable={false}
                style={{ left: at.x - f.w / 2, top: at.y - f.h, width: f.w, height: f.h, zIndex: z + 3, clipPath: `inset(${s.cover[0] * 100}% 0 ${(1 - s.cover[1]) * 100}% 0)` }} />
              {/* 하얀 접힌 단을 위로 한 장 더 덧대 턱 밑을 덮는다 */}
              {s.band && (
                // eslint-disable-next-line @next/next/no-img-element
                <img className={styles.cover} src={furnitureSrc(f.id)} alt="" draggable={false}
                  style={{ left: at.x - f.w / 2, top: at.y - f.h - s.band.up, width: f.w, height: f.h, zIndex: z + 3,
                    clipPath: `inset(${s.band.top * 100}% ${(1 - s.band.x[1]) * 100}% ${(1 - s.cover[0]) * 100}% ${s.band.x[0] * 100}%)` }} />
              )}
            </Fragment>
          ))}
          {/* 친구는 방석 발 줄 깊이로 그린다. 러그 층(1)에 그리면 앞에 놓인 소파에 파묻힌다(2026-12-22 사용자 「드래곤이 묻힌다 소파에」) */}
          {pet && spot && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.guest} src={pet} alt="" draggable={false} style={{ left: at.x - spot.w / 2, top: at.y + spot.dy, width: spot.w, zIndex: Math.max(z + 1, Math.round(at.y) + 1) }} />
          )}
        </Fragment>
      );
    })}
  </>;
}
