"use client";
// 집 꾸미기 판(GAME-212 2단계, 2026-12-18 질문지 답 「집 안 꾸미기 창」「등급별 제한」).
// 내 집 안에서는 가구를 사서 놓고 · 바닥과 벽지를 바꾸고, 집이 없을 때는 「내 모습」에서 가진 가구를 보고 살 수 있다(house = null).
// 가구는 계정 것이라 집이 비워져도 남는다. 값 · 잔액 · 놓는 수 · 방 넓이는 DB 함수(furniture_act)가 지킨다.
import { useEffect, useState } from "react";
import { FURNITURE, FURNITURE_CATS, FURNITURE_MAX, FURNITURE_QTY_MAX, FURNITURE_SETS, PET_SPOTS, SET_PARTS, ROOM_FLOORS, ROOM_WALLS, furnitureOf, furnitureSrc, setItems, skinItem, skinSrc, type FurnitureCat, type RoomSkin } from "@/lib/space/furniture";
import { TITLE_LIST } from "@/lib/space/titles";
import { ROOM_WALL, roomFloor } from "@/lib/space/houseRoom";
import type { HouseGrade } from "@/lib/space/houses";
import { clampPlace, readFurnitureState, readRoomDecor, type FurnitureState, type RoomDecor } from "@/lib/space/roomDecor";
import { petStand } from "./RoomFurniture";
import { inYard } from "./PetCallPicker";
import styles from "./Decor.module.css";

async function post(body: unknown): Promise<Record<string, unknown>> {
  const r = await fetch("/api/space/furniture", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data ?? {};
}
const n = (v: number) => v.toLocaleString("ko-KR");
const PLACE_NAME = { floor: "바닥", rug: "깔개", wall: "벽" } as const;
// 세트는 「전체」 바로 다음에 둔다(2026-12-19 세트 가구)
const CATS = (Object.keys(FURNITURE_CATS) as FurnitureCat[]).sort((a, b) => Number(b === "set") - Number(a === "set"));
/** 벽 장식을 처음 거는 높이: 키 큰 것(벽난로 · 큰 창)은 바닥선에, 나머지는 벽 가운데 */
const wallOf = (h: number, g: HouseGrade) => { const top = roomFloor(g).top; return h > 130 ? top : top - Math.round((ROOM_WALL - h) / 2); };

export default function DecorPanel({ house, decor, art, picked, at, onDecor, onPick, onClose, yard = [] }: {
  /** 꾸미는 내 집. null이면 「내 모습」의 보유 가구 칸(보고 사기만) */
  house: { id: string; grade: HouseGrade } | null;
  decor: RoomDecor | null; art: Record<string, string>; picked: number | null;
  /** 새 가구를 놓을 자리(내가 서 있는 곳) */
  at?: () => { x: number; y: number } | null;
  onDecor?: (d: RoomDecor) => void; onPick?: (id: number | null) => void; onClose?: () => void;
  /** 마당에 나와 있는 친구(표시 값). 집 안 친구 자리에는 고를 수 없다(2026-12-22 「마당에 배치한 펫과 겹치면안됨」) */ yard?: (string | null)[];
}) {
  const [state, setState] = useState<FurnitureState | null>(null);
  const [tab, setTab] = useState<"item" | "floor" | "wall">("item");
  const [cat, setCat] = useState<FurnitureCat | "all" | "mine">(house ? "all" : "mine");
  const [setPick, setSetPick] = useState(FURNITURE_SETS[0].id);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [sure, setSure] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    post({}).then((d) => { const s = readFurnitureState(d.state); if (alive && s) setState(s); }).catch((e: Error) => { if (alive) setMessage(e.message); });
    return () => { alive = false; };
  }, []);

  const act = (body: Record<string, unknown>) => {
    if (busy) return;
    setBusy(true); setMessage(""); setSure(null);
    post(body).then((d) => {
      const s = readFurnitureState(d.state), room = readRoomDecor(d.room);
      if (s) setState(s);
      if (room) onDecor?.(room);
    }).catch((e: Error) => setMessage(e.message)).finally(() => setBusy(false));
  };
  /** 사기는 두 번 눌러야 한다(발자국은 돌려받지 못한다) */
  const buy = (item: string) => { if (sure === item) act({ do: "buy", item }); else { setSure(item); setMessage(""); } };

  const owned = state?.owned ?? {}, used = state?.used ?? {};
  const placed = decor?.items.length ?? 0, max = house ? FURNITURE_MAX[house.grade] : 0;
  const pickedItem = (picked !== null && decor?.items.find((i) => i.id === picked)) || null, pickedF = pickedItem && furnitureOf(pickedItem.item);
  const shown = cat === "set" ? setItems(setPick).map((id) => furnitureOf(id)!).filter(Boolean)
    : FURNITURE.filter((f) => (cat === "all" ? true : cat === "mine" ? (owned[f.id] ?? 0) > 0 : f.cat === cat));
  /** 세트에서 모은 가구 수(하나라도 가지면 모은 것) */
  const setGot = (id: string) => setItems(id).filter((i) => (owned[i] ?? 0) > 0).length;
  const pickedSet = FURNITURE_SETS.find((s) => s.id === setPick)!, setTitle = TITLE_LIST.find((t) => t.metric === pickedSet.metric);
  const anyOwned = FURNITURE.some((f) => (owned[f.id] ?? 0) > 0);

  const skinTile = (kind: "floor" | "wall", s: RoomSkin) => {
    const item = skinItem(kind, s.id), has = s.price === 0 || (owned[item] ?? 0) > 0, on = (kind === "floor" ? decor?.floor : decor?.wall) === s.id;
    return (
      <li key={item} data-owned={has || undefined}>
        {s.id === 0 ? <i style={{ background: "repeating-linear-gradient(45deg, var(--color-gardenia) 0 8px, var(--color-cream) 8px 16px)" }} /> : <i style={{ backgroundImage: `url("${skinSrc(kind, s.id)}")` }} />}
        <b>{s.name}</b>
        <small>{s.price === 0 ? "기본" : has ? "보유" : `👣 ${n(s.price)}`}</small>
        <div>
          {has ? (house && <button type="button" className={styles.put} aria-pressed={on} disabled={busy || on} onClick={() => act({ do: "skin", house: house.id, item })}>{on ? "쓰는 중" : "바꾸기"}</button>)
            : <button type="button" className={styles.buy} data-sure={sure === item || undefined} disabled={busy} onClick={() => buy(item)}>{sure === item ? "정말 사기" : "사기"}</button>}
        </div>
      </li>
    );
  };

  return (
    <section className={styles.panel} data-shelf={!house || undefined} aria-label={house ? "집 꾸미기" : "보유 가구"} onPointerDown={(e) => e.stopPropagation()}>
      <div className={styles.head}>
        <strong>{house ? "🛋️ 집 꾸미기" : "🛋️ 보유 가구"}</strong>
        {state && <span>👣 {n(state.balance)}</span>}
        {house && <span>놓은 가구 {placed}/{max}</span>}
        {onClose && <button type="button" aria-label="꾸미기 닫기" onClick={onClose}>✕</button>}
      </div>

      {house && pickedItem && pickedF && (
        <div className={styles.pickBar}>
          <div>
            <b>{pickedF.name}</b>
            <button type="button" disabled={busy} onClick={() => { act({ do: "remove", house: house.id, id: pickedItem.id }); onPick?.(null); }}>치우기</button>
            <button type="button" onClick={() => onPick?.(null)}>선택 풀기</button>
          </div>
          {PET_SPOTS[pickedItem.item] && (state?.pets.some((p) => !inYard(p.tag, yard)) ? (
            <div>
              <small>여기 있을 친구</small>
              {state.pets.filter((p) => !inYard(p.tag, yard)).map((p) => (
                <button key={p.id} type="button" aria-pressed={pickedItem.petId === p.id} disabled={busy} onClick={() => act({ do: "pet", house: house.id, id: pickedItem.id, pet: pickedItem.petId === p.id ? "" : p.id })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {petStand(art, p.tag) && <img src={petStand(art, p.tag)!} alt="" />}
                  {pickedItem.petId === p.id ? "빼기" : "두기"}
                </button>
              ))}
            </div>
          ) : <small>{state?.pets.length ? "마당에 나와 있지 않은 친구만 둘 수 있어요." : "드래곤이나 신수가 생기면 이 자리에 둘 수 있어요."}</small>)}
        </div>
      )}

      {house && (
        <div className={styles.tabs} role="group" aria-label="꾸밀 것">
          <button type="button" aria-pressed={tab === "item"} onClick={() => setTab("item")}>가구</button>
          <button type="button" aria-pressed={tab === "floor"} onClick={() => setTab("floor")}>바닥</button>
          <button type="button" aria-pressed={tab === "wall"} onClick={() => setTab("wall")}>벽지</button>
        </div>
      )}
      {tab === "item" && (
        <div className={styles.cats} role="group" aria-label="가구 분류">
          <button type="button" aria-pressed={cat === "mine"} onClick={() => setCat("mine")}>보유</button>
          <button type="button" aria-pressed={cat === "all"} onClick={() => setCat("all")}>전체</button>
          {CATS.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{FURNITURE_CATS[c]}</button>)}
        </div>
      )}
      {tab === "item" && cat === "set" && (
        <div className={styles.cats} role="group" aria-label="가구 세트">
          {FURNITURE_SETS.map((s) => {
            const got = setGot(s.id);
            return <button key={s.id} type="button" aria-pressed={setPick === s.id} onClick={() => setSetPick(s.id)}>{`${s.icon} ${s.name} ${got}/${SET_PARTS.length}${got >= SET_PARTS.length ? " ✓" : ""}`}</button>;
          })}
        </div>
      )}

      {message ? <p className={styles.note} data-warn role="alert">{message}</p>
        : house && tab === "item" && placed >= max ? <p className={styles.note} data-warn>
          {`가구 ${placed}/${max} · 이 집 등급에서 놓을 수 있는 만큼 다 놓았어요. ${house.grade < 5 ? `집 등급을 올리면 ${FURNITURE_MAX[(house.grade + 1) as 2 | 3 | 4 | 5]}개까지 놓을 수 있어요. ` : ""}놓인 가구를 눌러 치우면 다른 가구를 놓을 수 있어요.`}</p>
        : <p className={styles.note}>{house && tab === "item" && <b>{`가구 ${placed}/${max} · `}</b>}{house
          ? (tab === "item" ? "「놓기」를 누르면 내가 선 자리에 놓여요. 놓인 가구는 끌어서 옮기고, 눌러서 치워요. 산 가구는 집이 비워져도 내 것으로 남아요." : "한 번 사면 계속 내 것이에요. 다음 집에서도 쓸 수 있어요.")
          : "집이 비워져도 가구는 여기 그대로 남아요. 집에 입주한 뒤 집 안에서 「집 꾸미기」를 누르면 놓을 수 있어요."}</p>}

      <ul className={styles.grid}>
        {tab === "floor" && ROOM_FLOORS.map((s) => skinTile("floor", s))}
        {tab === "wall" && ROOM_WALLS.map((s) => skinTile("wall", s))}
        {tab === "item" && cat === "set" && <li style={{ gridColumn: "1 / -1" }}><small>{`${pickedSet.icon} ${pickedSet.name} 세트 ${setGot(pickedSet.id)}/${SET_PARTS.length} · 다 모으면 칭호 「${setTitle?.label ?? ""}」`}</small></li>}
        {tab === "item" && shown.map((f) => {
          const own = owned[f.id] ?? 0, out = used[f.id] ?? 0;
          return (
            <li key={f.id} data-owned={own > 0 || undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={furnitureSrc(f.id)} alt="" loading="lazy" draggable={false} />
              <b>{f.name}</b>
              <small>{own > 0 ? `보유 ${own}${out ? ` · 놓음 ${out}` : ""}` : `${PLACE_NAME[f.place]} · 👣 ${n(f.price)}`}</small>
              <div>
                {house && own - out > 0 && (
                  <button type="button" className={styles.put} disabled={busy || placed >= max} title={placed >= max ? `이 등급에서는 ${max}개까지 놓을 수 있어요` : undefined}
                    onClick={() => { const me = at?.() ?? { x: 1200, y: 1500 }; act({ do: "place", house: house.id, item: f.id, ...clampPlace(f, house.grade, me.x, f.place === "wall" ? wallOf(f.h, house.grade) : me.y - 46) }); }}>놓기</button>
                )}
                <button type="button" className={styles.buy} data-sure={sure === f.id || undefined} disabled={busy || own >= FURNITURE_QTY_MAX} onClick={() => buy(f.id)}>
                  {sure === f.id ? `👣 ${n(f.price)} 정말 사기` : own > 0 ? "하나 더" : "사기"}
                </button>
              </div>
            </li>
          );
        })}
        {tab === "item" && cat === "mine" && state && !anyOwned && <li style={{ gridColumn: "1 / -1" }}><small>아직 가진 가구가 없어요. 「전체」에서 골라 보세요.</small></li>}
      </ul>
    </section>
  );
}
