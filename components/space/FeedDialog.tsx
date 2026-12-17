"use client";

// 펫 영양제 노점 (GAME-83). 중세 시장 노점(까망 연금술사 옆)에서 발자국으로 영양제를 사서 바로 먹인다.
// 하나 먹이면 한 단계 자란다: 아기 → 꼬마 → 청소년 → 성인(2026-12-03 사용자 「영양제를 사서 멕이면 펫이 진화」「100발자국 정도」).
// 랜덤 없음. 값·잔액·단계는 DB 함수(feed_pet)가 정한다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { Nest } from "@/lib/space/nest";
import { ADULT_STAGE, FEED_PRICE, FLY_STAGE, MAX_STAGE, PETS, PET_STAGES, petImage, petKind, petName, type PetId } from "@/lib/space/pets";

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/nest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

export default function FeedDialog({ images, onGrown, onClose }: { images: Record<string, string>; onGrown: () => Promise<void>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [nest, setNest] = useState<Nest | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [grown, setGrown] = useState<{ pet: PetId; stage: number } | null>(null);
  useEffect(() => {
    ref.current?.showModal();
    post<{ nest: Nest }>({}).then((d) => setNest(d.nest)).catch((e: Error) => setError(e.message));
  }, []);
  const price = nest?.feed ?? FEED_PRICE;
  const mine = PETS.flatMap((p) => { const n = nest?.pets.find((x) => x.pet === p.id); return n ? [{ ...p, ...n }] : []; });

  const feed = async (pet: PetId, stage: number) => {
    if (!nest || !confirm(`${petName(pet)}에게 펫 영양제(발자국 ${price}개)를 먹일까요?\n${PET_STAGES[stage]} → ${PET_STAGES[stage + 1]}`)) return;
    setBusy(true); setError("");
    try {
      const d = await post<{ nest: Nest }>({ do: "feed", pet });
      footprintsChanged();
      setNest(d.nest);
      setGrown({ pet, stage: stage + 1 });
      // 데리고 다니는 드래곤이면 마을 모습도 바로 바꾼다
      if (d.nest.pets.find((p) => p.pet === pet)?.following) await onGrown().catch(() => {});
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="feed-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[88dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#f6ecd2] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중세 왕국 · 시장</p>
          <h2 id="feed-title" className="mt-1 text-2xl font-bold">🧪 펫 영양제</h2>
          <p className="mt-1 text-sm text-ink-soft">한 병 먹이면 한 단계 자라요. 아기 → 꼬마 → 청소년 → 성인. 다 자라면 등에 타고 다닐 수 있어요!</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="px-6 py-5" aria-live="polite">
        {error && <p role="alert" className="mb-3 text-sm text-mocha-deep">{error}</p>}
        {!nest && !error && <p className="text-sm text-mute">노점을 살피는 중…</p>}
        {grown ? (
          <div className="grid place-items-center gap-2 py-2 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {petImage(images, "stand", grown.pet, grown.stage) && <img src={petImage(images, "stand", grown.pet, grown.stage)} alt={petName(grown.pet)} className="h-56 w-56 object-contain motion-safe:animate-bounce" />}
            <p className="text-sm font-bold text-mocha-deep">쑥쑥 자랐어요!</p>
            <h3 className="text-2xl font-black">{petName(grown.pet)} <span className="text-base font-bold text-mute">{PET_STAGES[grown.stage]}</span></h3>
            {grown.stage === ADULT_STAGE && <p className="text-sm text-ink-soft">다 자랐어요! 데리고 다니면 등에 타고 다녀요 🐉 영양제를 한 번 더 먹이면 날 수 있어요</p>}
            {grown.stage === FLY_STAGE && <p className="text-sm text-ink-soft">날 수 있게 됐어요! 타고 「🪽 날기」를 누르면 무엇이든 넘어 날아가요</p>}
            <button type="button" autoFocus onClick={() => setGrown(null)} className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white">좋아요!</button>
          </div>
        ) : nest && <>
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-cream p-4">
            <p className="font-bold">펫 영양제 한 병 <b className="tabular-nums">🐾 {price}</b><span className="mt-0.5 block text-xs font-normal text-ink-soft">사자마자 고른 드래곤에게 먹여요. 뽑기가 아니라 먹이면 꼭 한 단계 자라요.</span></p>
            <p className="shrink-0 text-xs text-mute">내 발자국 🐾 {nest.balance.toLocaleString()}</p>
          </div>
          {mine.length === 0 ? (
            <p className="mt-5 text-sm text-ink-soft">아직 드래곤이 없어요. 아래쪽 <b>🥚 용 둥지</b>에서 알을 먼저 사 주세요.</p>
          ) : (
            <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {mine.map((p) => {
                const done = p.stage >= MAX_STAGE;
                return (
                  <li key={p.id} className={`flex flex-col items-center rounded-2xl border p-2 text-center ${p.following ? "border-mocha bg-mocha-tint" : "border-line"}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {petImage(images, "stand", p.id, p.stage) && <img src={petImage(images, "stand", p.id, p.stage)} alt="" className="h-20 w-20 object-contain" />}
                    <b className="text-sm">{p.name}</b>
                    <span className="text-[11px] text-mute">{petKind(p.id)} · {PET_STAGES[p.stage]}</span>
                    <span className="mt-1 flex gap-0.5" aria-label={`${PET_STAGES.length}단계 중 ${p.stage + 1}단계`}>
                      {PET_STAGES.map((_, i) => <i key={i} className={`h-1.5 w-5 rounded-full ${i <= p.stage ? "bg-mocha" : "bg-gardenia"}`} />)}
                    </span>
                    <button type="button" disabled={busy || done || nest.balance < price} onClick={() => void feed(p.id, p.stage)}
                      className="mt-2 rounded-full bg-ink px-3 py-1.5 text-[11px] font-bold text-white disabled:bg-gardenia disabled:text-mute">
                      {done ? "날 수 있어요 🪽" : nest.balance < price ? "발자국이 모자라요" : `먹이기 → ${PET_STAGES[p.stage + 1]}`}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>}
      </div>
    </dialog>
  );
}
