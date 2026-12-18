"use client";

// 드래곤 경마장 결과 창 (GAME-221, 2026-12-18 사용자 「드래곤 경마장 돈 걸어놓고 창 닫으면 왜 알림창 안떠? 경기 시작되면 내가 땄는지 잃었는지 가운데 창 뜨면서 알려줘야지」「다른데 가있어도 떠야함 이건」).
// 사이트 맨 바깥(app/layout)에 하나만 둔다: 마을 어느 존에 있든, 마을 밖 다른 화면에 있든 걸어 둔 판이 끝나면 가운데에 결과 창을 띄운다.
// 결과 · 정산은 DB 함수(dragon_race)가 정하고, 본 판은 DB(seen)와 이 브라우저에 적어 같은 창이 두 번 뜨지 않는다.
// 걸어 둔 판이 없으면 아무것도 묻지 않는다(마을에 들어올 때만 마을이 읽은 상태를 넘겨받는다).

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { RACERS, type RaceState } from "@/lib/space/race";
import { RACE_CHECK, RACE_SETTLE_MS, forgetRaceBet, markRaceSeen, onPendingChange, pendingRace, raceDialogIsOpen, raceOpener, raceSeen, rememberRaceBet, resultKey, resultsToShow, type RaceResult } from "@/lib/space/raceNotice";

async function read(): Promise<{ state: RaceState | null; gone: boolean }> {
  const r = await fetch("/api/space/race", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
  const d = await r?.json().catch(() => null);
  // 로그인이 풀렸거나 마을을 쓸 수 없으면 더 묻지 않는다
  return { state: r?.ok && d?.race ? (d.race as RaceState) : null, gone: r?.status === 401 || r?.status === 403 };
}
const nameOf = (no: number) => RACERS[no - 1]?.name ?? "드래곤";

export default function RaceResultNotice() {
  const [queue, setQueue] = useState<RaceResult[]>([]);
  const [held, setHeld] = useState(false); // 경마장 창이 열려 있는 동안은 기다린다
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let alive = true, reading = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    // 읽은 상태로 할 일: 못 본 결과는 창에 올리고, 아직 안 끝난 내 판은 끝나는 시각을 적어 둔다
    const take = (s: RaceState) => {
      const pending = pendingRace();
      const found = resultsToShow(s, pending);
      if (s.mine && !s.mine.paid && s.at < s.end) rememberRaceBet(s.race, s.at, s.end);
      else if (pending && !found.some((r) => r.race === pending.race) && (s.race > pending.race || s.at >= s.end)) forgetRaceBet(pending.race); // 취소했거나 이미 본 판
      if (!found.length || !alive) return;
      footprintsChanged();
      setQueue((q) => [...q, ...found.filter((r) => !q.some((x) => resultKey(x) === resultKey(r)))]);
    };
    const check = async (tries: number) => {
      if (reading) return;
      reading = true;
      const { state, gone } = await read();
      reading = false;
      if (!alive) return;
      if (state) take(state);
      else if (gone) forgetRaceBet();
      else if (tries > 0) timer = setTimeout(() => void check(tries - 1), 5000);
    };
    // 걸어 둔 판이 끝날 때에 맞춰 한 번 묻는다
    const schedule = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      const p = pendingRace();
      if (!p) return;
      const wait = p.end + RACE_SETTLE_MS - Date.now();
      // 하루 넘게 지난 판은 DB도 알려 주지 않는다
      if (wait < -86_400_000) { forgetRaceBet(p.race); return; }
      timer = setTimeout(() => void check(3), Math.max(0, wait));
    };
    // 걸어 둔 판 · 본 판 · 경마장 창이 바뀌면(이 창이든 다른 창이든) 다시 맞춘다
    const changed = () => {
      setHeld(raceDialogIsOpen());
      setQueue((q) => (q.some((r) => raceSeen(r)) ? q.filter((r) => !raceSeen(r)) : q));
      schedule();
    };
    schedule();
    const off = onPendingChange(changed);
    const checked = (e: Event) => { const s = (e as CustomEvent).detail as RaceState | null; if (s) take(s); };
    window.addEventListener(RACE_CHECK, checked);
    // 잠든 탭은 타이머가 늦으므로 돌아오면 다시 맞춘다
    const back = () => { if (document.visibilityState === "visible") schedule(); };
    document.addEventListener("visibilitychange", back);
    return () => { alive = false; off(); window.removeEventListener(RACE_CHECK, checked); document.removeEventListener("visibilitychange", back); if (timer) clearTimeout(timer); };
  }, []);

  const now = held ? null : queue[0] ?? null;
  useEffect(() => {
    const d = ref.current;
    if (now && d && !d.open) d.showModal();
  }, [now]);

  const close = () => {
    if (!now) return;
    markRaceSeen(now);
    setQueue((q) => q.filter((r) => resultKey(r) !== resultKey(now)));
    footprintsChanged();
  };
  if (!now) return null;
  const win = (now.won ?? 0) > 0;
  const name = nameOf(now.dragon);
  const how = now.kind === "place" ? "3등 안에 들기" : "1등 맞히기";
  const open = raceOpener();
  return (
    <dialog ref={ref} key={resultKey(now)} aria-labelledby="race-result-title" onCancel={(e) => { e.preventDefault(); close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(380px,calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-center text-ink shadow-2xl backdrop:bg-ink/55">
      <div className={`px-6 pb-5 pt-7 ${win ? "bg-[#fff3c4]" : "bg-[#efe9dc]"}`}>
        <p className="text-xs font-bold text-mocha-deep">🐉 드래곤 경마장 · 경주 결과{queue.length > 1 ? ` (${queue.length}판)` : ""}</p>
        <p aria-hidden="true" className="mt-3 text-5xl motion-safe:animate-bounce">{win ? "🎉" : "😢"}</p>
        <h2 id="race-result-title" className="mt-2 text-2xl font-black">{win ? "땄어요!" : "잃었어요"}</h2>
        <p className={`mt-1 text-4xl font-black tabular-nums ${win ? "text-[#a0700e]" : "text-ink-soft"}`}>
          {win ? `+${(now.won ?? 0).toLocaleString()}` : `-${now.amount.toLocaleString()}`}<span className="ml-1 text-base font-bold">발자국</span>
        </p>
      </div>
      <div className="px-6 py-5 text-sm">
        <p className="font-bold">{name} {now.rank ? `${now.rank}등` : ""} · {how}{win ? " 성공" : " 실패"}</p>
        <p className="mt-1 text-ink-soft">
          {win
            ? `건 ${now.amount.toLocaleString()}개 → 받은 ${(now.won ?? 0).toLocaleString()}개 (늘어난 발자국 +${Math.max(0, (now.won ?? 0) - now.amount).toLocaleString()})`
            : `1등은 ${nameOf(now.winner)} · 건 발자국 ${now.amount.toLocaleString()}개를 잃었어요`}
        </p>
        <div className="mt-5 flex justify-center gap-2">
          {open && <button type="button" onClick={() => { close(); open(); }} className="rounded-full border border-line-strong px-4 py-2.5 text-sm font-bold text-ink-soft">경마장 보기</button>}
          <button type="button" autoFocus onClick={close} className="rounded-full bg-ink px-6 py-2.5 text-sm font-bold text-white">{queue.length > 1 ? "다음 결과" : "확인"}</button>
        </div>
      </div>
    </dialog>
  );
}
