"use client";

// 드래곤 경마장 알림 (GAME-202, 2026-12-16 사용자 「다른데 가있을때 경마가 시작되면 어떻게 알려줘?」「당연히 어느존에 있든 알려줘야지, 걸어놨으면」).
// 마을에 있는 동안 내가 건 판만 지켜본다: 출발할 때와 끝났을 때 화면 위에 알림을 띄운다. 걸지 않았으면 아무것도 하지 않는다.
// 끝난 뒤 한 번 읽으면 DB 함수(dragon_race)가 정산하므로 상단 발자국도 바로 맞는다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { RACERS, type RaceState } from "@/lib/space/race";

async function read(): Promise<RaceState | null> {
  const r = await fetch("/api/space/race", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
  const d = await r?.json().catch(() => null);
  return r?.ok && d?.race ? (d.race as RaceState) : null;
}
interface Note { key: string; tone: "go" | "win" | "lose"; text: string }

/** kick: 경마장 창에서 걸 때마다 바뀌는 값(다시 읽으라는 신호). quiet: 경마장 창이 열려 있으면 알림은 띄우지 않는다(창이 직접 보여 준다) */
export default function RaceWatch({ kick, quiet, onOpen }: { kick: number; quiet: boolean; onOpen: () => void }) {
  const [note, setNote] = useState<Note | null>(null);
  const quietRef = useRef(quiet);
  useEffect(() => { quietRef.current = quiet; }, [quiet]);

  useEffect(() => {
    let alive = true;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const show = (n: Note) => { if (alive && !quietRef.current) setNote(n); };
    void read().then((s) => {
      if (!alive || !s?.mine || s.mine.paid) return;
      const race = s.race, mine = s.mine, name = RACERS[mine.dragon - 1]?.name ?? "드래곤";
      // 끝난 뒤 읽어서 정산하고 결과를 알린다. 한 번 실패하면 조금 뒤 다시 읽는다
      const finish = (again: number) => void read().then((r) => {
        if (!alive) return;
        const last = r?.last;
        if (!last || last.race !== race) { if (again > 0) timers.push(setTimeout(() => finish(again - 1), 5000)); return; }
        footprintsChanged();
        show(last.won
          ? { key: `end${race}`, tone: "win", text: `🎉 맞혔어요! ${RACERS[last.dragon - 1]?.name} ${last.rank ?? 1}등 · 발자국 ${last.won.toLocaleString()}개를 받았어요` }
          : { key: `end${race}`, tone: "lose", text: `아쉬워요. 1등은 ${RACERS[last.winner - 1]?.name} · 건 발자국 ${last.amount.toLocaleString()}개를 잃었어요` });
      });
      if (s.at < s.start) timers.push(setTimeout(() => show({ key: `go${race}`, tone: "go", text: `🐉 드래곤 경주 출발! ${name}에게 발자국 ${mine.amount.toLocaleString()}개를 걸었어요(${mine.kind === "place" ? "3등 안에 들기" : "1등 맞히기"})` }), (s.start - s.at) * 1000));
      timers.push(setTimeout(() => finish(3), Math.max(0, s.end - s.at + 1.5) * 1000));
    });
    return () => { alive = false; timers.forEach(clearTimeout); };
  }, [kick]);

  // 알림은 8초 뒤 사라진다
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 8000);
    return () => clearTimeout(t);
  }, [note]);

  if (!note || quiet) return null;
  return (
    <button key={note.key} type="button" role="status" onPointerDown={(e) => e.stopPropagation()} onClick={() => { setNote(null); onOpen(); }}
      className={`fixed left-1/2 top-[108px] z-[100020] max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-full border-2 px-5 py-2.5 text-sm font-bold shadow-lg motion-safe:animate-bounce ${note.tone === "win" ? "border-[#b98a1e] bg-[#fff3c4] text-ink" : note.tone === "lose" ? "border-line-strong bg-paper text-ink-soft" : "border-mocha bg-[#f6ecd2] text-ink"}`}>
      {note.text} <span className="ml-1 text-xs font-bold text-mocha-deep">경마장 보기 ›</span>
    </button>
  );
}
