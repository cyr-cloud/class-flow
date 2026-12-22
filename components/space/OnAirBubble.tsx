"use client";

// 스튜디오 PD 책상 의자에 앉은 사람 머리 위 「🔴 ON AIR」 말풍선(2026-12-22 사용자 「앉은 사람은 자기 채널 홍보할수있게」
// 「좋댓구알~ 이런거」 → 질문지 「머리 위 ON AIR 말풍선 + 구독 버튼」). 앉을 때 한 번만 닉네임으로 채널을 찾는다(주기적으로 부르지 않는다).
import { useEffect, useState } from "react";
import { channelTitle, subsText, type ChannelView } from "@/lib/space/channel";
import styles from "./SpaceRoom.module.css";

export default function OnAirBubble({ x, y, nickname, mine }: { x: number; y: number; nickname: string; mine: boolean }) {
  const [ch, setCh] = useState<ChannelView | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/space/channel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "lookup", nickname }) })
      .then((r) => r.json().catch(() => ({}))).then((d) => { if (live && Array.isArray(d.channels) && d.channels[0]) setCh(d.channels[0]); })
      .catch(() => {});
    return () => { live = false; };
  }, [nickname]);
  const sub = async () => {
    if (!ch) return;
    setBusy(true); setMsg("");
    const r = await fetch("/api/space/channel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "subscribe", key: ch.key, from: "card", nickname }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { if (Array.isArray(d.channels) && d.channels[0]) setCh(d.channels[0]); setMsg(d.result === "subscribed" ? "구독했어요!" : "구독을 취소했어요."); }
    else setMsg(d.message ?? "구독하지 못했어요.");
  };
  return (
    <div className={styles.onAir} style={{ left: x, top: y }} onPointerDown={(e) => e.stopPropagation()}>
      <b className={styles.onAirTag}>🔴 ON AIR</b>
      <span className={styles.onAirName}>{ch ? channelTitle(ch) : `${nickname}의 채널`}{ch ? <small> · 구독자 {subsText(ch.subs)}</small> : null}</span>
      <span className={styles.onAirCall}>지금 당장 좋댓구알~ 👍💬🔔</span>
      {mine ? <span className={styles.onAirMine}>내 방송 중이에요</span>
        : ch && !ch.mine ? <button type="button" disabled={busy} onClick={sub} className={styles.onAirSub} data-on={ch.subscribed || undefined}>{ch.subscribed ? "구독 중 ✓" : "🔔 구독"}</button> : null}
      {msg && <span className={styles.onAirMine} role="status">{msg}</span>}
    </div>
  );
}
