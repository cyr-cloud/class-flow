"use client";

// 발자국 선물 (GAME-57). 내 발자국을 마을에 있는 사람에게 나눠 준다. 상대가 받은 것을 확인한 뒤에 보냈다고 알린다.

import { useEffect, useRef, useState } from "react";
import type { Fighter } from "./DuelDialog";
import { footprintsChanged } from "@/lib/footprints/changed";
import styles from "./Duel.module.css";

export async function giftPost<T>(body: Record<string, unknown>): Promise<T> {
  const r = await fetch("/api/space/gift", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  footprintsChanged();
  return data.gift as T;
}
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function GiftDialog({ you, balance, send, onClose }: {
  you: Fighter; balance: () => Promise<number | null>; send: (m: { to: string; id: string }) => Promise<{ ok: boolean; error?: string }>; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [amount, setAmount] = useState(5);
  const [have, setHave] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(0);
  const ask = useRef(balance);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
    let alive = true;
    ask.current().then((n) => { if (alive) setHave(n); }).catch(() => { /* 보낼 때 다시 확인한다 */ });
    return () => { alive = false; };
  }, []);
  const bad = !Number.isInteger(amount) || amount < 1 || amount > 100 || (have !== null && amount > have);

  async function give(e: React.FormEvent) {
    e.preventDefault();
    if (busy || bad) return;
    setBusy(true);
    setMessage("");
    let id = "";
    try {
      id = (await giftPost<{ id: string }>({ do: "create", amount })).id;
      const r = await send({ to: you.pid, id });
      let state = "open";
      for (let i = 0; r.ok && i < 10 && state === "open"; i++) {
        await wait(700);
        const s = await giftPost<{ state: string; balance: number }>({ do: "state", id });
        state = s.state;
        if (state === "done") setHave(s.balance);
      }
      if (state === "open") state = (await giftPost<{ state: string }>({ do: "cancel", id })).state;
      if (state === "done") setDone(amount);
      else setMessage(r.ok ? `${you.name}님이 받지 못했어요(하루 받기 한도를 넘었거나 연결이 끊겼어요). 내 발자국은 그대로예요.` : r.error ?? "보내지 못했어요.");
    } catch (x) { setMessage(x instanceof Error ? x.message : "보내지 못했어요."); } finally { setBusy(false); }
  }

  return (
    <dialog ref={ref} className={`${styles.duel} ${styles.gift}`} aria-label="발자국 선물" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current && !busy) ref.current?.close(); }}>
      <div className={styles.head}><h2>🐾 발자국 선물</h2><button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button></div>
      <div className={styles.to}>
        <span className={styles.fighter}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <i>{you.face && <img src={you.face} alt="" draggable={false} />}</i><b>{you.name}</b>
        </span>
      </div>
      {done > 0 ? <div className={styles.end}>
        <p className={styles.big} role="status">🎁 {you.name}님에게 {done}을 선물했어요!</p>
        {have !== null && <p className={styles.hint}>🐾 내 발자국 {have}</p>}
        <button type="button" className={styles.go} autoFocus onClick={() => ref.current?.close()}>닫기</button>
      </div> : <form onSubmit={give}>
        <div className={styles.picks} role="group" aria-label="보낼 발자국">
          {[1, 5, 10, 20].map((n) => <button key={n} type="button" aria-pressed={amount === n} onClick={() => setAmount(n)}>🐾 {n}</button>)}
        </div>
        <label className={styles.amount}>직접 쓰기 <input type="number" inputMode="numeric" min={1} max={100} value={Number.isNaN(amount) ? "" : amount} onChange={(e) => setAmount(e.target.valueAsNumber)} /></label>
        <p className={styles.hint}>{have === null ? "내 발자국에서 나가요." : `내 발자국 ${have}에서 나가요.`} 레벨은 내려가지 않아요. 보낸 선물은 되돌릴 수 없어요.</p>
        {message && <p className={styles.hint} role="alert">{message}</p>}
        <button type="submit" className={styles.go} disabled={busy || bad}>{busy ? "보내는 중…" : have !== null && amount > have ? "발자국이 모자라요" : "선물하기"}</button>
      </form>}
    </dialog>
  );
}
