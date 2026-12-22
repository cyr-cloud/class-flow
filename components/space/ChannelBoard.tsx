"use client";

// 스튜디오 「내 채널 · 구독자 전광판」 그림(cr-screen)에 이번 달 인기 채널 1~3위를 띄운다
// (2026-12-22 사용자 「채널 보드판에 현재 채널 순위 뜨도록 만들어줘, 지금 암거도 안떠」「3위정도까지 뜨면 될듯」).
// 스튜디오에 들어올 때 · 스튜디오 방 창을 닫을 때만 읽는다(주기적으로 부르지 않는다). 누르면 「내 채널」 창이 열린다.
import { useEffect, useState } from "react";
import { channelTitle, subsText, type ChannelView } from "@/lib/space/channel";
import { ChannelFace } from "./MyChannel";
import { openChannel } from "./ChannelPosts";

/** 전광판 그림(원본 425×321)에서 잰 화면 칸(원본 픽셀) */
const SRC_W = 425, SCREEN = { x: 44, y: 96, w: 328, h: 140 }; // 2026-12-22 「조금만 더 위로」: 가운데를 17px 위로

export default function ChannelBoard({ prop, version, onOpen }: { prop: { x: number; y: number; w: number; h: number }; version: number; onOpen: () => void }) {
  const [top, setTop] = useState<ChannelView[] | null>(null);
  const [month, setMonth] = useState("");
  useEffect(() => {
    let alive = true;
    fetch("/api/space/channel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "state" }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { channel?: { top?: ChannelView[]; month?: string } } | null) => { if (alive && d?.channel) { setTop((d.channel.top ?? []).slice(0, 3)); setMonth(d.channel.month ?? ""); } })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [version]);
  if (!top) return null;
  const s = prop.w / SRC_W, left = prop.x - prop.w / 2 + SCREEN.x * s, topPx = prop.y - prop.h + SCREEN.y * s, w = SCREEN.w * s, h = SCREEN.h * s;
  const mm = Number(month.slice(5, 7)) || new Date().getMonth() + 1;
  return (
    <div onPointerDown={(e) => e.stopPropagation()} aria-label={`${mm}월 인기 채널`} role="group"
      style={{ position: "absolute", left, top: topPx, width: w, height: h, zIndex: Math.round(prop.y) + 1 }}
      className="flex flex-col justify-center gap-2 overflow-hidden rounded-lg px-6 py-3 text-left text-ink">
      <button type="button" onClick={onOpen} title="내 채널 열기" className="text-center text-[30px] font-black text-mocha-deep hover:underline">📺 {mm}월 인기 채널</button>
      {top.length ? top.map((t, i) => (
        <button type="button" key={t.key} onClick={() => openChannel(t.key)} title="채널 보기" className="flex items-center gap-3 text-left text-[25px] leading-tight hover:underline">
          <span className="w-9 shrink-0 text-center">{["🥇", "🥈", "🥉"][i]}</span>
          <ChannelFace c={t} size={40} />
          <b className="min-w-0 flex-1 truncate">{channelTitle(t)}</b>
          <span className="shrink-0 tabular-nums text-ink-soft">{subsText(t.subs)}</span>
        </button>
      )) : <button type="button" onClick={onOpen} className="text-center text-[22px] text-ink-soft">아직 채널이 없어요 · 눌러서 내 채널 열기</button>}
    </div>
  );
}
