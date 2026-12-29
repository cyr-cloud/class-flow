"use client";

// 정령의 가호 나눠주기 (GAME-166h, 2026-12-13 사용자 결정). 같은 방 누구에게나, 하루 3명.
// 받은 사람은 내 가호와 똑같은 효과를 1시간 받는다. 받을 수 있는지(같은 가호·오늘 이미 받음 등)는 DB가 정한다.

import { useEffect, useRef, useState } from "react";
import type { Fighter } from "./DuelDialog";
import { createShare, SHARE_PER_DAY, shareEffect, shareState, SPIRIT_NAMES, spiritImage, spiritStars, type Spirit, type SpiritStar } from "@/lib/space/spiritBlessing";
import { guardianFor } from "@/lib/space/guardians";
import styles from "./Duel.module.css";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SpiritShareDialog({ you, spirit, star, left, send, onShared, onClose }: {
  you: Fighter; spirit: Spirit; /** 내 가호의 ★. 받는 사람도 이만큼 세다 */ star: SpiritStar; left: number | undefined;
  send: (m: { to: string; id: string }) => Promise<{ ok: boolean; error?: string }>;
  onShared: () => void; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  const [remaining, setRemaining] = useState(left);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const name = SPIRIT_NAMES[spirit];
  const used = remaining !== undefined && remaining <= 0;

  async function give() {
    if (busy || used) return;
    setBusy(true);
    setMessage("");
    try {
      const made = await createShare();
      setRemaining(made.left);
      const r = await send({ to: you.pid, id: made.id });
      if (!r.ok) { setMessage(r.error ?? "전하지 못했어요."); return; }
      let state: { state: string; reason: string | null; left: number } = { state: "open", reason: null, left: made.left };
      for (let i = 0; i < 10 && state.state === "open"; i++) {
        await wait(700);
        state = await shareState(made.id);
      }
      setRemaining(state.left);
      if (state.state === "done") { setDone(true); onShared(); }
      else setMessage(state.reason ?? `${you.name}님이 받지 못했어요. 나눔 횟수는 그대로예요.`);
    } catch (x) { setMessage(x instanceof Error ? x.message : "나누지 못했어요."); } finally { setBusy(false); }
  }

  return (
    <dialog ref={ref} className={`${styles.duel} ${styles.gift}`} aria-label="가호 나눠주기" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current && !busy) ref.current?.close(); }}>
      <div className={styles.head}>
        <h2>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={spiritImage(spirit)} alt="" width={22} height={22} style={{ display: "inline", verticalAlign: "-4px", marginRight: 6 }} />
          {name}의 가호 나눠주기
        </h2>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>
      <div className={styles.to}>
        <span className={styles.fighter}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <i>{you.face && <img src={you.face} alt="" draggable={false} />}</i><b>{you.name}</b>
        </span>
      </div>
      {done ? <div className={styles.end}>
        <p className={styles.big} role="status">✨ {you.name}님에게 {name}의 가호를 나눠줬어요!</p>
        {remaining !== undefined && <p className={styles.hint}>오늘 남은 나눔 {Math.max(0, remaining)}/{SHARE_PER_DAY}</p>}
        <button type="button" className={styles.go} autoFocus onClick={() => ref.current?.close()}>닫기</button>
      </div> : <div>
        <p className={styles.hint}><b>{you.name}님이 받는 효과 {spiritStars(star)}</b><br />{shareEffect(spirit, star)}</p>
        <p className={styles.hint}>내 신수의 단계만큼 나눠 줘요. {star < 3 ? `${guardianFor(spirit)?.name ?? "신수"} 단계가 오르면 받는 사람의 효과도 세져요.` : "가장 센 단계예요!"}</p>
        <p className={styles.hint}>하루 {SHARE_PER_DAY}명까지 나눌 수 있어요{remaining !== undefined && ` · 오늘 남은 나눔 ${Math.max(0, remaining)}/${SHARE_PER_DAY}`}. 내 가호는 그대로예요.</p>
        {message && <p className={styles.hint} role="alert">{message}</p>}
        <button type="button" className={styles.go} disabled={busy || used} onClick={() => void give()}>{busy ? "나누는 중…" : used ? "오늘 나눔을 다 썼어요" : "나눠주기"}</button>
      </div>}
    </dialog>
  );
}
