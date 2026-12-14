"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useRef, useState } from "react";
import styles from "./WingShopPreview.module.css";

import { WINGS, WING_PRICE, wingImage, type Wing, type WingId } from "@/lib/space/wingList";

export { WINGS, wingImage, type WingId };

// 2026-12-14 학생 공개: shop을 넘기면 진짜 상점(발자국 잔액·가진 날개는 DB). 없으면 예전처럼 체험(tryOnly)만
export default function WingShopPreview({ avatar, onClose, tryOnly = false, shop, onBuy, onEquip }: {
  avatar?: string; onClose: () => void; tryOnly?: boolean;
  shop?: { balance: number; owned: readonly WingId[]; wearing: WingId | null; price: number; open: boolean };
  onBuy?: (id: WingId) => Promise<void>; onEquip?: (id: WingId | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wing, setWing] = useState<Wing>(WINGS[0]);
  const [flying, setFlying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const owned = shop?.owned ?? [];
  const price = shop?.price ?? WING_PRICE;
  const purchased = owned.includes(wing.id);
  const wearing = shop?.wearing === wing.id;
  async function buy() {
    if (!onBuy || busy) return;
    setBusy(true);
    setMessage("");
    try { await onBuy(wing.id); setMessage(`${wing.name}을(를) 샀어요! 「달기」를 누르면 모든 존에서 보여요.`); }
    catch (e) { setMessage(e instanceof Error ? e.message : "날개를 사지 못했어요."); }
    setBusy(false);
  }
  useEffect(() => { dialog.current?.showModal(); }, []);

  return (
    <dialog className={styles.shop} ref={dialog} onCancel={onClose} aria-labelledby="wing-shop-title">
      <header className={styles.header}>
        <div><h2 id="wing-shop-title">{tryOnly ? "날개 체험" : "루루의 날개 상점"}</h2>{!tryOnly && shop && <p>내 발자국 <strong>{shop.balance.toLocaleString()}</strong></p>}</div>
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
        {!tryOnly && shop && !purchased && <button type="button" disabled={busy || !shop.open || shop.balance < price} title={!shop.open ? "판타지 모험대를 연 사람만 살 수 있어요" : shop.balance < price ? `발자국이 ${price - shop.balance}개 모자라요` : undefined} onClick={() => void buy()}>{`발자국 ${price}으로 사기`}</button>}
        {purchased && onEquip && <button type="button" disabled={busy} onClick={() => onEquip(wearing ? null : wing.id)}>{wearing ? "날개 벗기" : "달기"}</button>}
      </div>
      {message && <p className={styles.message} role="status">{message}</p>}
      <div className={styles.shelf} aria-label="날개 목록">
        {WINGS.map((item) => (
          <button key={item.id} type="button" aria-pressed={item.id === wing.id} onClick={() => setWing(item)}>
            <img src={wingImage(item.id, true)} alt="" />
            <span>{item.name}</span>{!tryOnly && shop && <small>{shop.wearing === item.id ? "다는 중" : owned.includes(item.id) ? "보유" : `발자국 ${price}`}</small>}
          </button>
        ))}
      </div>
    </dialog>
  );
}
