"use client";

// 마을 프로필 카드의 「내 채널」 한 줄(GAME-238, 2026-12-19 사용자 「다른 사람이 채널 구독 누르면 그것도 볼수있음 좋겠어, 서로 구독해줄수있도록」
// → 질문지 「인기 채널 목록 + 마을 프로필 카드」). 카드를 열 때 한 번만 닉네임으로 채널을 찾는다(주기적으로 부르지 않는다).
// 스튜디오가 안 열린 사람에게는 빈 목록이 와서 아무것도 보이지 않는다.

import { useEffect, useState } from "react";
import { channelTitle, subsText, type ChannelView } from "@/lib/space/channel";
import { ChannelFace } from "./MyChannel";
import { openChannel } from "./ChannelPosts";

export default function CardChannel({ nickname }: { nickname: string }) {
  const [list, setList] = useState<ChannelView[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/space/channel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "lookup", nickname }) })
      .then((r) => r.json().catch(() => ({}))).then((d) => { if (live) setList(Array.isArray(d.channels) ? d.channels : []); })
      .catch(() => {});
    return () => { live = false; };
  }, [nickname]);
  if (!list.length) return null;
  const sub = async (key: string) => {
    setBusy(true); setMsg("");
    const r = await fetch("/api/space/channel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "subscribe", key, from: "card", nickname }) });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { if (Array.isArray(d.channels)) setList(d.channels); setMsg(d.result === "subscribed" ? "구독했어요." : "구독을 취소했어요."); }
    else setMsg(d.message ?? "구독하지 못했어요.");
  };
  return (
    <div className="mt-2 space-y-1 text-left">
      {list.map((c) => (
        <div key={c.key} className="flex items-center gap-2 rounded-xl bg-cream px-2 py-1.5">
          <ChannelFace c={c} size={28} />
          <button type="button" onClick={() => openChannel(c.key)} title="채널 보기, 게시글, 댓글" className="min-w-0 flex-1 text-left leading-tight hover:underline"><b className="block truncate text-xs">📺 {channelTitle(c)}</b><span className="text-[11px] text-mute">구독자 {subsText(c.subs)}, 구독한 사람 {c.followers}명, 채널 보기 ›</span></button>
          {!c.mine && <button type="button" aria-pressed={c.subscribed} disabled={busy} onClick={() => void sub(c.key)} className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${c.subscribed ? "bg-line text-ink-soft" : "bg-ink text-paper"}`}>{c.subscribed ? "구독 중" : "구독"}</button>}
        </div>
      ))}
      {msg && <p className="text-[11px] text-mocha-deep" role="status">{msg}</p>}
    </div>
  );
}
