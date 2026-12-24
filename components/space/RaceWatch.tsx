"use client";

// 드래곤 경마장 알림 (GAME-202, 2026-12-16 사용자 「다른데 가있을때 경마가 시작되면 어떻게 알려줘?」「당연히 어느존에 있든 알려줘야지, 걸어놨으면」).
// 마을에 있는 동안 내가 건 판이 출발하면 가운데 큰 창(BigCall)으로 알린다. 걸지 않았으면 아무것도 하지 않는다.
// 끝난 뒤의 결과는 RaceResultNotice(가운데 창)가 맡는다(GAME-221).

import { useEffect, useRef, useState } from "react";
import BigCall from "./BigCall";
import { RACERS, type RaceState } from "@/lib/space/race";
import { raceChecked } from "@/lib/space/raceNotice";

async function read(): Promise<RaceState | null> {
  const r = await fetch("/api/space/race", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }).catch(() => null);
  const d = await r?.json().catch(() => null);
  return r?.ok && d?.race ? (d.race as RaceState) : null;
}
interface Note { key: string; text: string }

/** kick: 경마장 창에서 걸 때마다 바뀌는 값(다시 읽으라는 신호). quiet: 경마장 창이 열려 있으면 알림은 띄우지 않는다(창이 직접 보여 준다)
 *  결과(땄어요 · 잃었어요)는 사이트 맨 바깥의 가운데 창(RaceResultNotice, GAME-221)이 맡는다. 여기는 읽은 상태를 넘기고 출발만 알린다 */
export default function RaceWatch({ kick, quiet, onOpen }: { kick: number; quiet: boolean; onOpen: () => void }) {
  const [note, setNote] = useState<Note | null>(null);
  const quietRef = useRef(quiet);
  useEffect(() => { quietRef.current = quiet; }, [quiet]);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    void read().then((s) => {
      if (!alive || !s) return;
      // 마을에 들어올 때 · 걸 때마다: 걸어 둔 판의 끝나는 시각과 못 본 결과를 결과 창에 넘긴다
      raceChecked(s);
      if (!s.mine || s.mine.paid || s.at >= s.start) return;
      const mine = s.mine, name = RACERS[mine.dragon - 1]?.name ?? "드래곤";
      timer = setTimeout(() => { if (alive && !quietRef.current) setNote({ key: `go${s.race}`, text: `${name}에게 발자국 ${mine.amount.toLocaleString()}개를 걸었어요(${mine.kind === "place" ? "3등 안에 들기" : "1등 맞히기"})` }); }, (s.start - s.at) * 1000);
    });
    return () => { alive = false; clearTimeout(timer); };
  }, [kick]);

  if (!note || quiet) return null;
  return (
    <BigCall key={note.key} icon="🐉" tab="🐉 드래곤 경주 출발!" title="드래곤 경주 출발!" seconds={20} onClose={() => setNote(null)}
      actions={[{ label: "확인", onClick: () => setNote(null) }, { label: "경마장 보기", main: true, onClick: () => { setNote(null); onOpen(); } }]}>
      <p>{note.text}</p><p>끝나면 결과 창이 떠요.</p>
    </BigCall>
  );
}
