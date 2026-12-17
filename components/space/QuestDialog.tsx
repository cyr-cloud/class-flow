"use client";

// 오늘의 의뢰판(2026-12-06 사용자 「일단 판타지 존부터 만들자, 길드 의뢰판이랑」 → 「의뢰판은 메인존에서 하기로 한거아냐?」).
// 누구나 오는 마을 자습관 왼쪽에 둔다(판타지 길드 앞 의뢰판도 같은 창).
// 매일 바뀌는 오늘의 의뢰 3개(모두에게 같다) · 진행도 · 「보상 받기」. 의뢰마다 발자국 15, 3개 모두 받으면 20 더.
// 진행도는 DB가 이미 쌓이는 활동 기록으로 센다(my_guild_quests).
// 2026-12-07 사용자 「길게 만드는거보다 탭을 나눠줘, 주간미션과 일간미션」 → 「오늘의 의뢰 / 이번 주 의뢰」 탭.
// 2026-12-14 사용자 「팀 기반 의뢰게시판도 개설해줘」 「의뢰 내용은 더 다양하게 구성해서 랜덤으로」 「팀원이 늘어날수록 … 올라가야해」
//   → 「👥 팀 의뢰」 탭: 팀마다 · 주마다 랜덤 3개, 목표는 팀원 수만큼 커지고 진행도는 팀원 기록을 합친다(my_team_quests).

import { useCallback, useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";

interface Quest { id: string; title: string; goal: number; unit: string; now: number; claimed: boolean; go?: string | null }
interface Week { start: string; end: string; reward: number; bonus: number; bonusClaimed: boolean; quests: Quest[] | null }
interface TeamQuest { id: string; slot: number; title: string; goal: number; unit: string; now: number; mine: number; claimed: boolean; go?: string | null; perMember: boolean; by?: { name: string; n: number; me: boolean }[] | null }
interface TeamBoard { team: { name: string; members: number } | null; start: string; end: string; reward: number; bonus: number; bonusClaimed?: boolean; quests?: TeamQuest[] }
interface Board { day: string; reward: number; bonus: number; bonusClaimed: boolean; quests: Quest[]; week?: Week }

export default function QuestDialog({ image, onClose, onGo }: { image?: string; onClose: () => void; onGo?: (go: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [board, setBoard] = useState<Board | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [told, setTold] = useState("");
  const [tab, setTab] = useState<"day" | "week" | "team">("day");
  const [team, setTeam] = useState<TeamBoard | null>(null);
  const readTeam = useCallback(async (): Promise<TeamBoard | null> => {
    const r = await fetch("/api/space/quest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "team" }) }).catch(() => null);
    const d = await r?.json().catch(() => null);
    return r?.ok ? d.team as TeamBoard : null;
  }, []);
  /** 의뢰판 읽기(상태는 부르는 쪽이 바꾼다) */
  const read = useCallback(async (): Promise<{ board?: Board; error?: string }> => {
    const r = await fetch("/api/space/quest", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
    const d = await r?.json().catch(() => null);
    return r?.ok ? { board: d.board as Board } : { error: typeof d?.message === "string" ? d.message : "의뢰판을 불러오지 못했어요." };
  }, []);
  const apply = useCallback((x: { board?: Board; error?: string }) => { setError(x.error ?? ""); if (x.board) setBoard(x.board); }, []);
  useEffect(() => { ref.current?.showModal(); read().then(apply); readTeam().then(setTeam); }, [read, apply, readTeam]);

  async function claimTeam(slot: number) {
    setBusy(`team${slot}`); setTold("");
    try {
      const r = await fetch("/api/space/quest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "teamclaim", slot }) }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (!r?.ok) { setTold(typeof d?.message === "string" ? d.message : "보상을 받지 못했어요."); return; }
      const got = (d.result?.gained ?? 0) + (d.result?.bonus ?? 0);
      setTold(d.result?.bonus ? `🎉 이번 주 팀 의뢰를 모두 끝냈어요! 발자국 ${got}개를 받았어요` : got ? `🐾 발자국 ${got}개를 받았어요` : "오늘 받을 수 있는 발자국을 다 받았어요. 내일 다시 받아 주세요");
      footprintsChanged();
      setTeam((t) => t && { ...t, quests: t.quests?.map((q) => q.slot === slot ? { ...q, claimed: true } : q) });
      void readTeam().then((t) => { if (t) setTeam(t); });
    } finally { setBusy(""); }
  }

  async function claim(id: string) {
    setBusy(id); setTold("");
    try {
      const r = await fetch("/api/space/quest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ do: "claim", id }) }).catch(() => null);
      const d = await r?.json().catch(() => null);
      if (!r?.ok) { setTold(typeof d?.message === "string" ? d.message : "보상을 받지 못했어요."); return; }
      const got = (d.result?.gained ?? 0) + (d.result?.bonus ?? 0);
      setTold(d.result?.bonus ? `🎉 ${d.result?.week ? "이번 주" : "오늘의"} 의뢰를 모두 끝냈어요! 발자국 ${got}개를 받았어요` : got ? `🐾 발자국 ${got}개를 받았어요` : "받을 수 있는 발자국을 이미 다 받았어요");
      footprintsChanged();
      // 받은 표시는 바로 바꾸고 버튼을 푼다. 전체 다시 읽기는 뒤에서(QUEST-FAST, 2026-12-16 사용자 「보상받기 누르는데 왜케 오래걸려」)
      const mark = (qs: Quest[]) => qs.map((q) => q.id === id ? { ...q, claimed: true } : q);
      setBoard((b) => b && { ...b, quests: mark(b.quests), week: b.week && { ...b.week, quests: b.week.quests && mark(b.week.quests) } });
      void read().then(apply);
    } finally { setBusy(""); }
  }

  const all = board?.quests.every((q) => q.claimed) ?? false;
  const week = board?.week;
  const weekAll = week?.quests?.every((q) => q.claimed) ?? false;
  const ready = (qs?: Quest[] | null) => (qs ?? []).filter((q) => !q.claimed && q.now >= q.goal).length;
  const tabs = [
    { id: "day" as const, label: "☀️ 오늘의 의뢰", left: ready(board?.quests) },
    ...(week?.quests?.length ? [{ id: "week" as const, label: "🗓️ 이번 주 의뢰", left: ready(week.quests) }] : []),
    // 팀이 있는 사람에게만 탭이 보인다(2026-12-14 사용자 「팀이 있는 사람한테만 보여야하는거 알지?」)
    ...(team?.team ? [{ id: "team" as const, label: "👥 팀 의뢰", left: (team.quests ?? []).filter((q) => !q.claimed && q.now >= q.goal && q.mine > 0).length }] : []),
  ];
  const teamAll = !!team?.quests?.length && team.quests.every((q) => q.claimed);
  function teamCard(q: TeamQuest, reward: number) {
    const done = q.now >= q.goal, key = `team${q.slot}`;
    return (
      <section key={q.slot} className="rounded-2xl border border-line bg-cream px-4 py-3" data-done={done || undefined}>
        <div className="flex items-center justify-between gap-2">
          <b className="flex-1 text-base">{q.title}</b>
          {q.go && onGo && !q.claimed && !done && <button type="button" onClick={() => { const go = q.go!; ref.current?.close(); onGo(go); }}
            className="shrink-0 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">이동하기 👣</button>}
          {q.claimed ? <span className="shrink-0 rounded-full bg-[#e5eedc] px-3 py-1 text-xs font-bold text-tendril">받음 ✓</span>
            : <button type="button" disabled={!done || q.mine < 1 || !!busy} onClick={() => claimTeam(q.slot)}
                className="shrink-0 rounded-full bg-mocha px-3 py-1.5 text-xs font-bold text-paper disabled:bg-line-strong disabled:text-paper">{busy === key ? "받는 중…" : !done ? "진행 중" : q.mine < 1 ? "함께해야 받아요" : `보상 받기 +${reward}`}</button>}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-gardenia" role="progressbar" aria-valuemin={0} aria-valuemax={q.goal} aria-valuenow={q.now} aria-label={`${q.title} 진행도`}>
          <div className="h-full rounded-full bg-tendril" style={{ width: `${Math.round((q.now / q.goal) * 100)}%` }} />
        </div>
        <p className="mt-1 text-right text-xs text-mute">팀 합계 {q.now} / {q.goal}{q.unit}</p>
        {q.by?.length ? <ul className="mt-1.5 flex flex-wrap gap-1.5" aria-label="팀원별 기록">
          {q.by.map((m, i) => <li key={i} className={`rounded-full border px-2 py-0.5 text-xs ${m.me ? "border-mocha bg-mocha-tint font-bold" : "border-line bg-paper text-ink-soft"}`}>{m.name} {m.n}{q.unit}</li>)}
        </ul> : null}
      </section>
    );
  }
  const shown = tabs.some((t) => t.id === tab) ? tab : "day";
  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
  function card(q: Quest, reward: number) {
    const done = q.now >= q.goal;
    const title = q.id === "forest6" ? `판타지 모험대에서 퀴즈 ${q.goal}개 모두 풀기` : q.title;
    return (
      <section key={q.id} className="rounded-2xl border border-line bg-cream px-4 py-3" data-done={done || undefined}>
        <div className="flex items-center justify-between gap-2">
          <b className="flex-1 text-base">{title}</b>
          {q.go && onGo && !q.claimed && !done && <button type="button" onClick={() => { const go = q.go!; ref.current?.close(); onGo(go); }}
            className="shrink-0 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">{q.go === "board" ? "내 강의실 열기 ↗" : "이동하기 👣"}</button>}
          {q.claimed ? <span className="shrink-0 rounded-full bg-[#e5eedc] px-3 py-1 text-xs font-bold text-tendril">받음 ✓</span>
            : <button type="button" disabled={!done || !!busy} onClick={() => claim(q.id)}
                className="shrink-0 rounded-full bg-mocha px-3 py-1.5 text-xs font-bold text-paper disabled:bg-line-strong disabled:text-paper">{busy === q.id ? "받는 중…" : done ? `보상 받기 +${reward}` : "진행 중"}</button>}
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-gardenia" role="progressbar" aria-valuemin={0} aria-valuemax={q.goal} aria-valuenow={q.now} aria-label={`${title} 진행도`}>
          <div className="h-full rounded-full bg-tendril" style={{ width: `${Math.round((q.now / q.goal) * 100)}%` }} />
        </div>
        <p className="mt-1 text-right text-xs text-mute">{q.now} / {q.goal}{q.unit}</p>
      </section>
    );
  }
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="quest-title"
      className="m-auto max-h-[88dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 bg-[#e9e0c8]">
        <div className="flex items-start gap-3 px-6 pb-3 pt-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="h-16 w-16 shrink-0 object-contain" />}
          <div className="flex-1">
            <p className="text-xs font-bold text-mocha-deep">마을 의뢰판</p>
            <h2 id="quest-title" className="mt-1 text-2xl font-bold">📜 의뢰판</h2>
            <p className="mt-1 text-sm text-ink-soft">「이동하기」를 누르면 그 장소로 가요.</p>
          </div>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
        </div>
        {board && tabs.length > 1 && <div role="tablist" aria-label="의뢰 종류" className="flex gap-1 px-6">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" id={`quest-tab-${t.id}`} aria-selected={shown === t.id} aria-controls="quest-panel" onClick={() => { setTab(t.id); setTold(""); }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-t-2xl px-4 py-2.5 text-sm font-bold ${shown === t.id ? "bg-paper text-ink" : "text-ink-soft hover:bg-paper/50"}`}>
              {t.label}{t.left > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-mocha px-1 text-[11px] text-paper" aria-label={`받을 보상 ${t.left}개`}>{t.left}</span>}
            </button>
          ))}
        </div>}
      </div>
      <div id="quest-panel" role={tabs.length > 1 ? "tabpanel" : undefined} aria-labelledby={tabs.length > 1 ? `quest-tab-${shown}` : undefined} className="space-y-3 px-6 py-5 text-sm" aria-live="polite">
        {error && <p role="alert" className="text-mocha-deep">{error}</p>}
        {!board && !error && <p className="text-center text-mute">의뢰서를 펼치는 중…</p>}
        {board && shown === "day" && <>
          <p className="text-xs text-mute">매일 바뀌어요 · 의뢰마다 발자국 {board.reward}, 셋 다 받으면 {board.bonus} 더</p>
          {board.quests.map((q) => card(q, board.reward))}
          <p className="rounded-2xl bg-gardenia px-4 py-2.5 text-center text-xs">{board.bonusClaimed || all ? `🎉 오늘의 의뢰 완료! 보너스 ${board.bonus} 받음` : `세 의뢰를 모두 받으면 보너스 발자국 ${board.bonus}`}</p>
          <p className="text-center text-xs text-mute">오늘(한국 시간) 한 일로 세요.</p>
        </>}
        {shown === "week" && week?.quests?.length ? <>
          <p className="text-xs text-mute">{md(week.start)}~{md(week.end)} · 의뢰마다 발자국 {week.reward}, 모두 받으면 {week.bonus} 더</p>
          {week.quests.map((q) => card(q, week.reward))}
          <p className="rounded-2xl bg-gardenia px-4 py-2.5 text-center text-xs">{week.bonusClaimed || weekAll ? `🎉 이번 주 의뢰 완료! 보너스 ${week.bonus} 받음` : `이번 주 의뢰를 모두 받으면 보너스 발자국 ${week.bonus}`}</p>
          <p className="text-center text-xs text-mute">월요일부터 한 일로 세요.</p>
        </> : null}
        {shown === "team" && team && (team.team ? <>
          <p className="text-xs text-mute">{team.team.name} · {team.team.members}명 · {md(team.start)}~{md(team.end)} · 의뢰마다 발자국 {team.reward}, 모두 받으면 {team.bonus} 더</p>
          {(team.quests ?? []).map((q) => teamCard(q, team.reward))}
          <p className="rounded-2xl bg-gardenia px-4 py-2.5 text-center text-xs">{team.bonusClaimed || teamAll ? `🎉 이번 주 팀 의뢰 완료! 보너스 ${team.bonus} 받음` : `팀 의뢰를 모두 받으면 보너스 발자국 ${team.bonus}`}</p>
          <p className="text-center text-xs text-mute">팀마다 매주 다른 의뢰가 붙어요. 팀원이 늘면 목표도 함께 커져요. 한 번이라도 함께한 팀원이 각자 보상을 받아요.</p>
        </> : null)}
        {told && <p className="text-center font-bold text-mocha-deep">{told}</p>}
      </div>
    </dialog>
  );
}
