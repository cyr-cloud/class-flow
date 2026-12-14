"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import styles from "./WingShopPreview.module.css";

export const WINGS = [
  { id: "sun-feather", name: "햇살 깃털 날개" },
  { id: "firefly", name: "반딧불 날개" },
  { id: "petal", name: "꽃잎 날개" },
  { id: "crescent", name: "초승달 날개" },
  { id: "maple", name: "단풍 날개" },
] as const;

type Wing = (typeof WINGS)[number];
export type WingId = Wing["id"];
const PRICE = 500;
export const wingImage = (id: Wing["id"], flying = false) =>
  `/test-wings/${id}-${flying ? "open" : "folded"}.webp`;

export default function WingShopPreview({ avatar, onClose, tryOnly = false, inventory, onBuy, onEquip }: { avatar?: string; onClose: () => void; tryOnly?: boolean; inventory?: readonly WingId[]; onBuy?: (id: WingId) => void; onEquip?: (id: WingId) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wing, setWing] = useState<Wing>(WINGS[0]);
  const [localOwned, setLocalOwned] = useState<WingId[]>([]);
  const owned = inventory ?? localOwned;
  const [flying, setFlying] = useState(false);
  const balance = (WINGS.length - owned.length) * PRICE;
  const purchased = owned.includes(wing.id);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog className={styles.shop} ref={dialog} onCancel={onClose} aria-labelledby="wing-shop-title">
      <header className={styles.header}>
        <div><h2 id="wing-shop-title">{tryOnly ? "날개 체험" : "루루의 날개 상점"}</h2>{!tryOnly && <p>테스트 잔액 <strong>{balance.toLocaleString()} 포인트</strong></p>}</div>
        <button type="button" onClick={onClose} aria-label="닫기">×</button>
      </header>
      <div className={styles.stage}>
        <div className={styles.shadow} data-flight={flying} />
        <div className={styles.model} data-flight={flying} data-avatar={!!avatar}>
          <img className={styles.wing} src={wingImage(wing.id, flying)} alt={`${wing.name} ${flying ? "펼친 모습" : "접은 모습"}`} />
          {avatar && <img className={styles.avatar} src={avatar} alt="내 캐릭터" />}
        </div>
      </div>
      <div className={styles.actions}>
        <button type="button" aria-pressed={flying} onClick={() => setFlying(!flying)}>{flying ? "착지" : "날아 보기"}</button>
        {!tryOnly && <button type="button" disabled={purchased || balance < PRICE} onClick={() => { if (onBuy) onBuy(wing.id); else setLocalOwned((items) => items.includes(wing.id) ? items : [...items, wing.id]); }}>{purchased ? "구매 완료" : "500 포인트로 시험 구매"}</button>}
        {purchased && onEquip && <button type="button" onClick={() => onEquip(wing.id)}>마을에서 장착</button>}
      </div>
      <div className={styles.shelf} aria-label="날개 목록">
        {WINGS.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === wing.id} onClick={() => setWing(item)}>
            <img src={wingImage(item.id, true)} alt="" />
            <span>{item.name}</span>{!tryOnly && <small>{owned.includes(item.id) ? "보유" : "500 포인트"}</small>}
          </button>
        ))}
      </div>
    </dialog>
  );
}
