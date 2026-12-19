"use client";

// 크리에이터 스튜디오 「내 채널」(GAME-236, 2026-12-19). 로비 전광판 앞에서 E로 연다.
// 사용자 결정(질문지): 구독자는 「스튜디오에서 한 것으로 자동 계산」, 보이는 곳은 「내 채널 창 + 칭호로」.
// 구독자는 DB my_channel()이 이미 있는 기록으로 센다(오늘 촬영 · 편집실 · AI 갤러리). 창을 열 때만 부른다.

import { useEffect, useState } from "react";

interface Parts { mission: number; edit: number; gallery: number; rank: number; solved: number; entries: number; votes: number; wins: number }
interface Channel { subs: number; parts: Parts; rank: number | null; total: number; top: { rank: number; nickname: string; subs: number; mine: boolean }[] }

const BUTTONS = [
  { at: 1000, name: "실버 버튼", icon: "🥈" },
  { at: 10000, name: "골드 버튼", icon: "🥇" },
  { at: 100000, name: "다이아 버튼", icon: "💎" },
];

/** 1234 → 1.2천, 12345 → 1.2만 */
export const subsText = (n: number) => n >= 10000 ? `${Math.floor(n / 1000) / 10}만` : n >= 1000 ? `${Math.floor(n / 100) / 10}천` : `${n}`;

export default function MyChannel() {
  const [ch, setCh] = useState<Channel | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    fetch("/api/space/studiochannel", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(async (r) => { const d = await r.json().catch(() => ({})); if (!live) return; if (r.ok && d.channel) setCh(d.channel as Channel); else setErr(d.message ?? "채널을 불러오지 못했어요."); })
      .catch(() => { if (live) setErr("채널을 불러오지 못했어요."); });
    return () => { live = false; };
  }, []);

  if (err) return <p className="px-6 py-6 text-sm text-ink-soft">{err}</p>;
  if (!ch) return <p className="px-6 py-6 text-sm text-mute">채널을 불러오는 중…</p>;

  const next = BUTTONS.find((b) => ch.subs < b.at);
  const got = BUTTONS.filter((b) => ch.subs >= b.at);
  const prevAt = got.at(-1)?.at ?? 0;
  const pct = next ? Math.max(2, Math.round(((ch.subs - prevAt) / (next.at - prevAt)) * 100)) : 100;
  const p = ch.parts;
  const rows = [
    { label: "🎬 오늘 촬영", value: p.mission, note: "맞히면 50 · 틀려도 10" },
    { label: "✂️ 편집실", value: p.edit, note: "맞히면 50 · 틀려도 10" },
    { label: "🖼️ AI 갤러리", value: p.gallery, note: `출품 ${p.entries}번 × 300 · 받은 표 ${p.votes}개 × 100` },
    { label: "🏆 주제전 순위", value: p.rank, note: `1등 3,000 · 2등 1,500 · 3등 800${p.wins ? ` · 1등 ${p.wins}번` : ""}` },
  ];

  return (
    <div className="space-y-5 px-6 py-5">
      <section className="rounded-2xl bg-ink px-5 py-4 text-paper">
        <p className="text-xs font-bold text-paper/70">구독자</p>
        <p className="mt-1 text-4xl font-bold tabular-nums">{ch.subs.toLocaleString("ko-KR")}<span className="ml-1 text-lg font-bold text-paper/70">명</span></p>
        <p className="mt-1 text-sm text-paper/80">
          {got.length ? got.map((b) => `${b.icon} ${b.name}`).join(" · ") : "아직 받은 버튼이 없어요"}
          {ch.rank ? ` · 스튜디오 ${ch.rank}위 / ${ch.total}채널` : ""}
        </p>
        {next ? (
          <div className="mt-3">
            <div className="h-2 overflow-hidden rounded-full bg-paper/20"><div className="h-full rounded-full bg-mocha" style={{ width: `${pct}%` }} /></div>
            <p className="mt-1 text-xs text-paper/70">{next.icon} {next.name}까지 {(next.at - ch.subs).toLocaleString("ko-KR")}명</p>
          </div>
        ) : <p className="mt-3 text-xs text-paper/70">💎 모든 버튼을 받았어요!</p>}
      </section>

      <section>
        <h3 className="text-sm font-bold">구독자는 어디서 왔나</h3>
        <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
          {rows.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span><span className="font-bold">{r.label}</span><span className="ml-2 text-xs text-mute">{r.note}</span></span>
              <span className="shrink-0 tabular-nums font-bold">+{r.value.toLocaleString("ko-KR")}</span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-mute">구독자는 사거나 바꿀 수 없어요. 연습 문제는 세지 않아요.</p>
      </section>

      <section>
        <h3 className="text-sm font-bold">📺 인기 채널</h3>
        {ch.top.length ? (
          <ol className="mt-2 space-y-1">
            {ch.top.map((t, i) => (
              <li key={i} className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${t.mine ? "bg-mocha-tint font-bold" : "bg-cream"}`}>
                <span><span className="inline-block w-7 tabular-nums text-mute">{t.rank}</span>{t.nickname}{t.mine ? " (나)" : ""}</span>
                <span className="tabular-nums">{subsText(t.subs)}</span>
              </li>
            ))}
          </ol>
        ) : <p className="mt-2 text-sm text-mute">아직 채널이 없어요. 오늘 촬영부터 시작해 보세요.</p>}
      </section>
    </div>
  );
}
