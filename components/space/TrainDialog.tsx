"use client";

// 중세 왕국 훈련장 입구(GAME-88). 마을에서 E로 열면 오늘 훈련 현황만 보여 주고, 훈련은 따로 페이지(/space/train)에서 한다.
// 코드 쓰는 칸이 넓어야 하고 마을 움직임 키(WASD·E)와 겹치지 않게 하려고 페이지로 나눴다(2026-12-03).

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TRAIN_STAGES } from "@/lib/space/trainRules";
import type { Train } from "@/lib/space/train";

export default function TrainDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [train, setTrain] = useState<Train | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    ref.current?.showModal();
    fetch("/api/space/train", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(async (r) => { const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message ?? "훈련장을 불러오지 못했어요."); setTrain(d.train as Train); })
      .catch((e: Error) => setError(e.message));
  }, []);
  const done = train?.problems.filter((p) => p.done.length === 3).length ?? 0;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="train-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#f3e6cf] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중세 왕국</p>
          <h2 id="train-title" className="mt-1 text-2xl font-bold">🗡️ 훈련장 · 파이썬 훈련</h2>
          <p className="mt-1 text-sm text-ink-soft">빈칸 채우기 → 한 줄 쓰기 → 코드 전부 쓰기</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm">
        {error && <p role="alert" className="text-mocha-deep">{error}</p>}
        {!train && !error && <p className="text-mute">훈련 기록을 펼치는 중…</p>}
        {train && (
          <>
            <p>오늘 받은 발자국 <b className="tabular-nums">🐾 {train.today} / {train.cap}</b>{train.today >= train.cap && " · 오늘 한도 끝(계속 연습할 수 있어요)"}</p>
            <p className="text-ink-soft">단계마다 {TRAIN_STAGES.map((s) => `${s.name} ${s.reward * (train.bonus ? 2 : 1)}`).join(" · ")}{train.bonus ? " (대표 캐릭터가 중세 왕국 캐릭터라 2배)" : ""}</p>
            <p className="text-ink-soft">끝까지 푼 문제 {done} / {train.problems.length}</p>
          </>
        )}
        <Link href="/space/train?tab=1" target="_blank" rel="noopener" className="mt-2 block rounded-full bg-ink px-5 py-2.5 text-center font-bold text-white">훈련 시작하기 →</Link>
        <p className="text-xs text-mute">훈련 화면은 새 탭에서 열려요. 마을 탭은 그대로 있어요. 끝나면 「훈련 끝내기」로 탭을 닫으면 돼요.</p>
      </div>
    </dialog>
  );
}
