"use client";

// 마을 우편함 (GAME-62). 버그 신고와 의견을 만든 사람에게 보낸다.

import { useEffect, useRef, useState } from "react";
import styles from "./Mail.module.css";

const KINDS = [{ id: "bug", name: "🐞 버그 신고", hint: "무엇을 했을 때 어떻게 됐는지 적어 주세요. 예) 광장에서 대결 신청을 눌렀는데 창이 안 떠요." }, { id: "idea", name: "💡 의견 · 바라는 점", hint: "이런 기능이 있으면 좋겠어요, 이건 불편해요 같은 이야기를 들려주세요." }, { id: "etc", name: "✉️ 기타", hint: "하고 싶은 말을 적어 주세요." }];

export default function MailDialog({ image, onClose }: { image: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [kind, setKind] = useState("bug");
  const [text, setText] = useState("");
  const [device, setDevice] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (busy || text.trim().length < 2) return;
    setBusy(true);
    setMessage("");
    try {
      const info = device ? `${navigator.userAgent.slice(0, 160)} · ${window.innerWidth}x${window.innerHeight}` : "";
      const r = await fetch("/api/space/feedback", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind, text: text.trim(), device: info }) });
      if (r.ok) setDone(true); else setMessage((await r.json().catch(() => null))?.message ?? "보내지 못했어요.");
    } catch { setMessage("연결하지 못했어요. 잠시 뒤 다시 해 주세요."); } finally { setBusy(false); }
  }
  return (
    <dialog ref={ref} className={styles.mail} aria-label="우편함" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current && !text.trim()) ref.current?.close(); }}>
      <div className={styles.head}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" draggable={false} />
        <div><h2>우편함</h2><p>클래스플로우를 만드는 사람에게 바로 전해져요.</p></div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>
      {done ? <div className={styles.done} role="status"><b>💌 잘 받았어요. 고마워요!</b><p>하나하나 읽고 고칠게요.</p><button type="button" className={styles.go} autoFocus onClick={() => ref.current?.close()}>닫기</button></div> : (
        <form onSubmit={send}>
          <div className={styles.kinds} role="group" aria-label="편지 종류">{KINDS.map((k) => <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.name}</button>)}</div>
          <textarea value={text} maxLength={1000} rows={6} autoFocus aria-label="편지 내용" placeholder={KINDS.find((k) => k.id === kind)?.hint} onChange={(e) => setText(e.target.value)} />
          <div className={styles.foot}>
            <label><input type="checkbox" checked={device} onChange={(e) => setDevice(e.target.checked)} /> 브라우저 종류와 화면 크기도 함께 보내기</label>
            <span>{text.length}/1000</span>
          </div>
          <p className={styles.note}>닉네임과 함께 전해져요. 비밀번호·전화번호 같은 개인정보는 적지 마세요.</p>
          {message && <p className={styles.note} role="alert">{message}</p>}
          <button type="submit" className={styles.go} disabled={busy || text.trim().length < 2}>{busy ? "보내는 중…" : "우편함에 넣기"}</button>
        </form>
      )}
    </dialog>
  );
}
