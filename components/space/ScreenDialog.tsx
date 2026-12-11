"use client";

// 전광판 신청곡 (GAME-60). 유튜브 링크를 넣으면 사이트가 확인한 뒤 순서에 넣는다.

import { useEffect, useRef, useState } from "react";
import type { ScreenState } from "@/lib/space/screen";
import styles from "./Billboard.module.css";

type Ack = Promise<{ ok: boolean; error?: string }>;

export default function ScreenDialog({ screen, admin, name, near, send, onClose }: {
  screen: ScreenState | null; admin: boolean; name: string; near: boolean; send: (event: string, ...args: unknown[]) => Ack; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [link, setLink] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !link.trim()) return;
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/space/video", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link }) });
      const d = await r.json();
      if (!r.ok) { setMessage(d.message); return; }
      const a = await send("screen:add", d.ticket);
      if (a.ok) { setLink(""); setMessage(`「${d.title}」 신청했어요!`); } else setMessage(a.error ?? "신청하지 못했어요.");
    } catch { setMessage("연결하지 못했어요. 잠시 뒤 다시 해 주세요."); } finally { setBusy(false); }
  }
  const act = async (event: string, ...args: unknown[]) => { const a = await send(event, ...args); setMessage(a.ok ? (event === "screen:skip" || event === "screen:back") && !admin && screen?.now?.by !== name ? "투표했어요. 노래를 켠 사람 절반이 누르면 넘어가요." : "" : a.error ?? "하지 못했어요."); };
  const now = screen?.now;
  return (
    <dialog ref={ref} className={styles.dialog} aria-label="전광판 신청곡" onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.head}><h2>📺 전광판 신청곡</h2><button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button></div>
      <div className={styles.now}>
        <div><b>{now ? `♪ ${now.title}` : "재생 중인 곡이 없어요"}</b><small>{now ? now.by ? `${now.by}님의 신청곡` : "12월의 캐롤" : "첫 곡을 신청해 보세요"}</small></div>
        {/* 이전 곡·다음 곡(2026-12-11). 관리자와 신청한 사람은 바로, 나머지는 투표: 「다음 곡 1/2」 = 누른 사람 1명 / 넘어가는 데 필요한 2명 */}
        {now && <button type="button" className={styles.pill} title={admin || now.by === name ? "이전 곡" : "노래를 켠 사람 절반이 누르면 이전 곡으로"} onClick={() => void act("screen:back")}>{admin || now.by === name ? "이전 곡" : `이전 곡 ${screen!.backs ?? 0}/${screen!.need}`}</button>}
        {now && admin && <button type="button" className={styles.pill} onClick={() => void act("screen:pass")}>다음 곡</button>}
        {now && <button type="button" className={styles.pill} title={admin || now.by === name ? undefined : "노래를 켠 사람 절반이 누르면 다음 곡으로"} onClick={() => void act("screen:skip")}>{admin ? "내리기" : now.by === name ? "다음 곡" : `다음 곡 ${screen!.votes}/${screen!.need}`}</button>}
      </div>
      {!!screen?.queue.length && <p className={styles.hint}>신청곡 목록 {screen.queue.length}/10 · 끝없이 돌려 틀어요</p>}
      {!!screen?.queue.length && (
        <ol className={styles.queue} aria-label="신청곡 목록">
          {screen.queue.map((q) => (
            <li key={q.n} data-on={q.on}><div><b>{q.on ? "▶ " : ""}{q.title}</b><small>{q.by}님</small></div>{(admin || q.by === name) && <button type="button" className={styles.pill} onClick={() => void act("screen:remove", q.n)}>지우기</button>}</li>
          ))}
        </ol>
      )}
      <form className={styles.form} onSubmit={add}>
        <input value={link} onChange={(e) => setLink(e.target.value)} maxLength={290} inputMode="url" autoComplete="off" aria-label="유튜브 링크" placeholder={near ? "유튜브 링크 붙여넣기" : "전광판 앞에서 신청할 수 있어요"} disabled={!near} />
        <button type="submit" disabled={busy || !near || !link.trim()}>{busy ? "확인 중" : "신청"}</button>
      </form>
      <p className={styles.hint} role="status">{message || "함께 듣기 좋은 영상만 신청해 주세요. 목록은 열 곡까지 저장되고, 가득 차면 가장 오래된 곡이 빠져요. 한 사람 세 곡까지, 한 곡은 10분까지예요."}</p>
    </dialog>
  );
}
