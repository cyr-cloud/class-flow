"use client";

// 오늘의 의뢰판(2026-12-06 사용자 「일단 판타지 존부터 만들자, 길드 의뢰판이랑」 → 「의뢰판은 메인존에서 하기로 한거아냐?」).
// 누구나 오는 마을 자습관 왼쪽에 둔다(판타지 길드 앞 의뢰판도 같은 창).
// 매일 바뀌는 오늘의 의뢰 3개(모두에게 같다) · 진행도 · 「보상 받기」. 의뢰마다 발자국 15, 3개 모두 받으면 20 더.
// 진행도는 DB가 이미 쌓이는 활동 기록으로 센다(my_guild_quests).

import { useCallback, useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

interface Quest { id: string; title: string; goal: number; unit: string; now: number; claimed: boolean; go?: string | null }
interface Week { start: string; end: string; reward: number; bonus: number; bonusClaimed: boolean; quests: Quest[] | null }
interface Board { day: string; reward: number; bonus: number; bonusClaimed: boolean; quests: Quest[]; week?: Week }

export default function QuestDialog({ image, onClose, onGo }: { image?: string; onClose: () => void; onGo?: (go: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [told, setTold] = useState("");
  /** 의뢰판 읽기(상태는 부르는 쪽이 바꾼다) */
  const read = useCallback(async (): Promise<{ board?: Board; error?: string }> => {
    const r = await fetch("/api/space/quest", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
    const d = await r?.json().catch(() => null);
    return r?.ok ? { board: d.board as Board } : { error: typeof d?.message === "string" ? d.message : "의뢰판을 불러오지 못했어요." };
  }, []);
  const apply = useCallback((x: { board?: Board; error?: string }) => { setError(x.error ?? ""); if (x.board) setBoard(x.board); }, []);
  useEffect(() => { ref.current?.showModal(); read().then(apply); }, [read, apply]);

  async function claim(id: string) {
    setBusy(id); setTold("");
    try {
      const r = await fetch("/api/space/quest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "claim", id }) }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (!r?.ok) { setTold(typeof d?.message === "string" ? d.message : "보상을 받지 못했어요."); return; }
      const got = (d.result?.gained ?? 0) + (d.result?.bonus ?? 0);
      setTold(d.result?.bonus ? `🎉 ${d.result?.week ? "이번 주" : "오늘의"} 의뢰를 모두 끝냈어요! 발자국 ${got}개를 받았어요` : got ? `🐾 발자국 ${got}개를 받았어요` : "받을 수 있는 발자국을 이미 다 받았어요");
      footprintsChanged();
      apply(await read());
    } finally { setBusy(""); }
  }

  const all = board?.quests.every((q) => q.claimed) ?? false;
  const week = board?.week;
  const weekAll = week?.quests?.every((q) => q.claimed) ?? false;
  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  function card(q: Quest, reward: number) {
    const done = q.now >= q.goal;
    return (
      <section key={q.id} className="rounded-2xl border border-line bg-cream px-4 py-3" data-done={done || undefined}>
        <div className="flex items-center justify-between gap-2">
          <b className="flex-1 text-base">{q.title}</b>
          {q.go && onGo && !q.claimed && !done && <button type="button" onClick={() => { const go = q.go!; ref.current?.close(); onGo(go); }}
            className="shrink-0 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">{q.go === "board" ? "게시판 열기 ↗" : "이동하기 👣"}</button>}
          {q.claimed ? <span className="shrink-0 rounded-full bg-[#e5eedc] px-3 py-1 text-xs font-bold text-tendril">받음 ✓</span>
            : <button type="button" disabled={!done || !!busy} onClick={() => claim(q.id)}
                className="shrink-0 rounded-full bg-mocha px-3 py-1.5 text-xs font-bold text-paper disabled:bg-line-strong disabled:text-paper">{busy === q.id ? "받는 중…" : done ? `보상 받기 +${reward}` : "진행 중"}</button>}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-gardenia" role="progressbar" aria-valuemin={0} aria-valuemax={q.goal} aria-valuenow={q.now} aria-label={`${q.title} 진행도`}>
          <div className="h-full rounded-full bg-tendril" style={{ width: `${Math.round((q.now / q.goal) * 100)}%` }} />
        </div>
        <p className="mt-1 text-right text-xs text-mute">{q.now} / {q.goal}{q.unit}</p>
      </section>
    );
  }
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="quest-title"
      className="m-auto max-h-[88dvh] w-[min(520px,calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start gap-3 bg-[#e9e0c8] px-6 pb-4 pt-6">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {image && <img src={image} alt="" className="h-16 w-16 shrink-0 object-contain" />}
        <div className="flex-1">
          <p className="text-xs font-bold text-mocha-deep">마을 의뢰판</p>
          <h2 id="quest-title" className="mt-1 text-2xl font-bold">📜 의뢰판</h2>
          <p className="mt-1 text-sm text-ink-soft">오늘의 의뢰 셋과 이번 주 의뢰. 「이동하기」를 누르면 그 장소로 가요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm" aria-live="polite">
        {error && <p role="alert" className="text-mocha-deep">{error}</p>}
        {!board && !error && <p className="text-center text-mute">의뢰서를 펼치는 중…</p>}
        {board && <h3 className="pt-1 text-base font-bold">☀️ 오늘의 의뢰 <span className="text-xs font-normal text-mute">매일 바뀌어요 · 의뢰마다 {board.reward}, 셋 다 {board.bonus} 더</span></h3>}
        {board?.quests.map((q) => card(q, board.reward))}
        {board && <p className="rounded-2xl bg-gardenia px-4 py-2.5 text-center text-xs">{board.bonusClaimed || all ? `🎉 오늘의 의뢰 완료! 보너스 ${board.bonus} 받음` : `세 의뢰를 모두 받으면 보너스 발자국 ${board.bonus}`}</p>}
        {week?.quests?.length ? <>
          <h3 className="pt-3 text-base font-bold">🗓️ 이번 주 의뢰 <span className="text-xs font-normal text-mute">{md(week.start)}~{md(week.end)} · 의뢰마다 {week.reward}, 모두 {week.bonus} 더</span></h3>
          {week.quests.map((q) => card(q, week.reward))}
          <p className="rounded-2xl bg-gardenia px-4 py-2.5 text-center text-xs">{week.bonusClaimed || weekAll ? `🎉 이번 주 의뢰 완료! 보너스 ${week.bonus} 받음` : `이번 주 의뢰를 모두 받으면 보너스 발자국 ${week.bonus}`}</p>
        </> : null}
        {told && <p className="text-center font-bold text-mocha-deep">{told}</p>}
        <p className="text-center text-xs text-mute">오늘의 의뢰는 오늘(한국 시간), 이번 주 의뢰는 월요일부터 한 일로 세요.</p>
      </div>
    </dialog>
  );
}
