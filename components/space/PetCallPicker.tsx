"use client";
// 집 안 친구 자리(방석 · 친구 집 · 둥지 · 제단)를 누르면 드래곤 · 신수를 부르는 작은 창(2026-12-22 사용자 「클릭하면 드래곤이나 신수를 부를수있도록」).
// 마당에 나와 있는 친구는 고를 수 없다(「대신 마당에 배치한 펫과 겹치면안됨」). 집주인만 연다.
import { useEffect, useState } from "react";
import { furnitureOf } from "@/lib/space/furniture";
import { readFurnitureState, readRoomDecor, type FurnitureState, type RoomDecor } from "@/lib/space/roomDecor";
import { petStand } from "./RoomFurniture";
import styles from "./Decor.module.css";

async function post(body: Record<string, unknown>) {
  const r = await fetch("/api/space/furniture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data ?? {};
}

/** 마당에 나와 있는 친구의 표시 값(mars3)과 같은 친구인지: 표시 값이 같으면 같은 친구다 */
export const inYard = (tag: string | null | undefined, yard: (string | null)[]) => !!tag && yard.includes(tag);

export default function PetCallPicker({ decor, spotId, yard, art, onDecor, onClose }: {
  decor: RoomDecor; spotId: number; yard: (string | null)[]; art: Record<string, string>;
  onDecor: (d: RoomDecor) => void; onClose: () => void;
}) {
  const [state, setState] = useState<FurnitureState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const spot = decor.items.find((i) => i.id === spotId);
  useEffect(() => {
    let alive = true;
    post({}).then((d) => { const s = readFurnitureState(d.state); if (alive && s) setState(s); }).catch((e: Error) => alive && setMessage(e.message));
    return () => { alive = false; };
  }, []);
  if (!spot) return null;
  const pets = (state?.pets ?? []).filter((p) => !inYard(p.tag, yard));
  const call = (pet: string) => {
    if (busy) return;
    setBusy(true); setMessage("");
    post({ do: "pet", house: decor.house, id: spot.id, pet }).then((d) => {
      const room = readRoomDecor(d.room);
      if (room) onDecor(room);
      onClose();
    }).catch((e: Error) => setMessage(e.message)).finally(() => setBusy(false));
  };
  return (
    <div className={styles.call} role="dialog" aria-label="친구 부르기" onPointerDown={(e) => e.stopPropagation()}>
      <div className={styles.callHead}><b>{furnitureOf(spot.item)?.name ?? "친구 자리"}</b><button type="button" onClick={onClose} aria-label="닫기">✕</button></div>
      {!state && !message && <small>불러오는 중…</small>}
      {state && (pets.length ? (
        <div className={styles.callList}>
          {pets.map((p) => (
            <button key={p.id} type="button" aria-pressed={spot.petId === p.id} disabled={busy} onClick={() => call(spot.petId === p.id ? "" : p.id)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {petStand(art, p.tag) && <img src={petStand(art, p.tag)!} alt="" />}
              {spot.petId === p.id ? "돌려보내기" : "부르기"}
            </button>
          ))}
        </div>
      ) : <small>{state.pets.length ? "마당에 나와 있지 않은 친구만 부를 수 있어요." : "드래곤이나 신수가 생기면 이 자리에 부를 수 있어요."}</small>)}
      {message && <small role="alert">{message}</small>}
    </div>
  );
}
