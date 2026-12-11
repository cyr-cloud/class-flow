"use client";

// 내 옆으로 부르기(GAME-158 · 2026-12-11 사용자 「반대로 해당 캐릭터 내가 있는곳으로 부르기 도 만들어줘, 대신 상대가 수락해야 오는걸로」).
// 받은 부르기. 대결 신청 카드처럼 화면을 막지 않고 위에 뜨고, 1분 안에 답하지 않으면 사라진다(마을 서버도 1분 뒤 답을 받지 않는다)
import { useEffect, useRef, useState } from "react";
import styles from "./Duel.module.css";

export const SUMMON_WAIT = 60_000;

export default function SummonInvite({ name, face, answer, onClose }: { name: string; face?: string; answer: (yes: boolean) => Promise<{ ok: boolean; error?: string }>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => { const t = setTimeout(() => close.current(), SUMMON_WAIT); return () => clearTimeout(t); }, []);
  const reply = async (yes: boolean) => {
    setBusy(true);
    const r = await answer(yes);
    if (r.ok || !yes) { onClose(); return; }
    setMessage(r.error ?? "가지 못했어요.");
    setBusy(false);
  };
  return (
    <section className={styles.invite} role="alertdialog" aria-label="부르기 요청" onPointerDown={(e) => e.stopPropagation()}>
      <span className={styles.fighter}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <i>{face && <img src={face} alt="" draggable={false} />}</i>
      </span>
      <div>
        <b>📣 {name}님이 불러요</b>
        <p>수락하면 {name}님 옆으로 바로 이동해요.</p>
        {message && <p role="alert">{message}</p>}
        <div className={styles.answer}>
          <button type="button" disabled={busy} onClick={() => void reply(true)}>수락</button>
          <button type="button" className={styles.plain} disabled={busy} onClick={() => void reply(false)}>거절</button>
        </div>
      </div>
    </section>
  );
}
