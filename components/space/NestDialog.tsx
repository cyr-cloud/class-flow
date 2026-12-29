"use client";
import { track } from "@/lib/analytics";

// 용 둥지 (GAME-82). 발자국으로 드래곤 알을 사면 바로 깨어나 데리고 다닌다(랜덤 알 · 바로 부화, 2026-12-03 사용자 선택).
// 아직 없는 드래곤 중 하나가 같은 확률로 나온다. 값·뽑기는 DB 함수가 정한다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { Nest } from "@/lib/space/nest";
import { PETS, PET_STAGES, petFile, petHatch, petImage, petKind, petName, petTag, type PetId } from "@/lib/space/pets";
import { readTestPet, writeTestPet } from "@/lib/space/petTest";

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/nest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}


export default function NestDialog({ images, admin = false, onFollow, onClose }: { images: Record<string, string>; admin?: boolean; onFollow: () => Promise<void>; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [nest, setNest] = useState<Nest | null>(null);
  const [error, setError] = useState("");
  /** 자라는 모습을 펼쳐 본 드래곤(2026-12-04 「펫 단계 전부 어디서 볼 수 있어? 지금은 영양제 먹여야 볼 수 있는데?」) */
  const [peek, setPeek] = useState<PetId | null>(null);
  const [busy, setBusy] = useState(false);
  const [hatch, setHatch] = useState<{ pet: PetId; done: boolean } | null>(null);
  // 관리자 드래곤 테스트(2026-12-04): 고른 드래곤·단계를 이 탭에서만 데리고 다닌다
  const [testTag, setTestTag] = useState(readTestPet);
  useEffect(() => {
    ref.current?.showModal();
    post<{ nest: Nest }>({}).then((d) => setNest(d.nest)).catch((e: Error) => setError(e.message));
  }, []);
  const owned = new Set(nest?.pets.map((p) => p.pet));
  const following = nest?.pets.find((p) => p.following)?.pet ?? null;
  const stage = (id: string) => nest?.pets.find((p) => p.pet === id)?.stage ?? 0;
  const left = PETS.length - owned.size;
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const buy = async () => {
    if (!nest || !confirm(`드래곤 알을 발자국 ${nest.price.toLocaleString("ko-KR")}개로 살까요?`)) return;
    setBusy(true); setError("");
    try {
      const d = await post<{ nest: Nest; hatched: PetId }>({ do: "buy" });
      footprintsChanged();
      track("egg_open", { kind: "dragon" }); // STAT-01
      // 영상이 있으면 알이 깨지는 영상을 끝까지 보여 주고, 없거나 움직임 줄이기면 바로 드래곤
      setHatch({ pet: d.hatched, done: reduce || !images[petHatch(d.hatched)] });
      setNest(d.nest);
      await onFollow().catch(() => {});
    } catch (e) { setError((e as Error).message); setHatch(null); }
    setBusy(false);
  };
  const follow = async (pet: PetId | null) => {
    setBusy(true); setError("");
    try {
      const d = await post<{ nest: Nest }>({ do: "follow", pet });
      setNest(d.nest);
      await onFollow();
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  const test = async (tag: string) => {
    setBusy(true); setError("");
    writeTestPet(tag);
    setTestTag(tag);
    await onFollow().catch((e: Error) => setError(e.message));
    setBusy(false);
  };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="nest-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[88dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#f6ecd2] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중세 왕국</p>
          <h2 id="nest-title" className="mt-1 text-2xl font-bold">🥚 용 둥지</h2>
          <p className="mt-1 text-sm text-ink-soft">알을 사면 바로 깨어나 나를 졸졸 따라다녀요. 행성 드래곤은 모두 여섯 마리! 시장 노점의 🧪 펫 영양제를 먹이면 쑥쑥 자라요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="px-6 py-5" aria-live="polite">
        {error && <p role="alert" className="mb-3 text-sm text-mocha-deep">{error}</p>}
        {!nest && !error && <p className="text-sm text-mute">둥지를 살피는 중…</p>}
        {hatch ? (
          <div className="grid place-items-center gap-2 py-2 text-center">
            {hatch.done && !images[petHatch(hatch.pet)] || reduce ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={images[petFile("stand", hatch.pet)]} alt={petName(hatch.pet)} className="h-56 w-56 object-contain" />
            ) : (
              // 검은 바탕 영상이라 어두운 둥근 칸에 그대로 보여 준다. 끝나면 마지막 장면(드래곤)에 멈춘다
              <video src={images[petHatch(hatch.pet)]} autoPlay muted playsInline aria-label={`알에서 ${petName(hatch.pet)}가 깨어나는 영상`}
                onEnded={() => setHatch((h) => h && { ...h, done: true })} onError={() => setHatch((h) => h && { ...h, done: true })}
                className="aspect-square w-full max-w-[340px] rounded-3xl bg-black object-cover" />
            )}
            {hatch.done ? <>
              <p className="text-sm font-bold text-mocha-deep">알이 깨어났어요!</p>
              <h3 className="text-2xl font-black">{petName(hatch.pet)} <span className="text-sm font-bold text-mute">{petKind(hatch.pet)}</span></h3>
              <p className="text-sm text-ink-soft">{PETS.find((p) => p.id === hatch.pet)?.about} · 지금부터 나를 따라다녀요</p>
              <button type="button" autoFocus onClick={() => setHatch(null)} className="mt-2 rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white">좋아요!</button>
            </> : <>
              <p className="text-sm text-mute">알이 깨어나고 있어요…</p>
              <button type="button" onClick={() => setHatch((h) => h && { ...h, done: true })} className="text-xs text-mute underline underline-offset-2">건너뛰기</button>
            </>}
          </div>
        ) : nest && <>
          <div className="flex items-center gap-4 rounded-2xl bg-cream p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {images["pet-egg-0"] && <img src={images["pet-egg-0"]} alt="" className="h-24 w-24 shrink-0 object-contain" />}
            <div className="min-w-0 flex-1">
              <p className="font-bold">드래곤 알 <b className="tabular-nums">🐾 {nest.price.toLocaleString("ko-KR")}</b></p>
              <p className="mt-0.5 text-xs leading-relaxed text-ink-soft">
                {left > 0 ? <>아직 없는 드래곤 {left}마리 중 한 마리가 <b>같은 확률(각 1/{left})</b>로 깨어나요. 이미 가진 드래곤은 다시 나오지 않아요.</> : "여섯 마리를 모두 모았어요! 🎉"}
              </p>
              <p className="mt-1 text-xs text-mute">내 발자국 🐾 {nest.balance.toLocaleString()}</p>
            </div>
            <button type="button" disabled={busy || left === 0 || nest.balance < nest.price} onClick={() => void buy()}
              className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white disabled:bg-gardenia disabled:text-mute">
              {left === 0 ? "다 모았어요" : nest.balance < nest.price ? "발자국이 모자라요" : busy ? "사는 중…" : "알 사기"}
            </button>
          </div>
          <h3 className="mt-5 text-sm font-bold">내 드래곤 <span className="font-normal text-mute">{owned.size} / {PETS.length}</span></h3>
          <ul className="mt-2 grid grid-cols-3 gap-2">
            {PETS.map((p) => {
              const got = owned.has(p.id);
              return (
                <li key={p.id} className={`flex flex-col items-center rounded-2xl border p-2 text-center ${following === p.id ? "border-mocha bg-mocha-tint" : "border-line"}`}>
                  {/* 아직 없는 드래곤은 그림자로 */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {petImage(images, "stand", p.id, stage(p.id)) && <img src={petImage(images, "stand", p.id, stage(p.id))} alt="" className={`h-20 w-20 object-contain ${got ? "" : "brightness-0 opacity-20"}`} />}
                  <b className="text-xs">{got ? p.name : "???"}</b>
                  {got && <span className="text-[10px] text-mute">{p.kind} · {PET_STAGES[stage(p.id)]}</span>}
                  {got && (following === p.id
                    ? <button type="button" disabled={busy} onClick={() => void follow(null)} className="mt-1 rounded-full bg-paper px-2.5 py-1 text-[11px] font-bold text-mocha-deep ring-1 ring-mocha">따라다니는 중 · 둥지에 두기</button>
                    : <button type="button" disabled={busy} onClick={() => void follow(p.id)} className="mt-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white disabled:bg-gardenia">데리고 다니기</button>)}
                  {got && <button type="button" aria-expanded={peek === p.id} onClick={() => setPeek(peek === p.id ? null : p.id)} className="mt-1 text-[11px] font-semibold text-mocha-deep underline-offset-2 hover:underline">🔍 자라는 모습</button>}
                </li>
              );
            })}
          </ul>
          {peek && (
            <section className="mt-3 rounded-2xl bg-cream p-3" aria-labelledby="pet-grow-title">
              <h3 id="pet-grow-title" className="text-sm font-bold">{petName(peek)} 자라는 모습 <span className="font-normal text-mute">영양제 한 번에 한 단계씩 자라요</span></h3>
              <ol className="mt-2 grid grid-cols-4 gap-2">
                {PET_STAGES.map((label, st) => {
                  const src = images[petFile("stand", peek, st)], now = stage(peek);
                  return (
                    <li key={label} className={`flex flex-col items-center rounded-xl bg-paper p-1.5 text-center ${st === now ? "ring-2 ring-mocha" : ""}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {src ? <img src={src} alt={`${petName(peek)} ${label}`} className={`h-16 w-16 object-contain ${st > now ? "opacity-60" : ""}`} /> : <span className="grid h-16 w-16 place-items-center text-2xl">❔</span>}
                      <b className="text-[11px]">{label}</b>
                      <span className="text-[10px] text-mute">{st === now ? "지금" : st < now ? "지나왔어요" : `영양제 ${st - now}번 더`}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          {admin && (
            <section className="mt-5 rounded-2xl border border-dashed border-mocha p-3" aria-labelledby="pet-test-title">
              <div className="flex items-center justify-between gap-2">
                <h3 id="pet-test-title" className="text-sm font-bold">🛠 관리자 테스트</h3>
                {testTag && <button type="button" disabled={busy} onClick={() => void test("")} className="rounded-full bg-paper px-2.5 py-1 text-[11px] font-bold text-mocha-deep ring-1 ring-mocha">테스트 끄기</button>}
              </div>
              <p className="mt-1 text-[11px] text-ink-soft">갖지 않은 드래곤도 단계별로 데리고 다녀 볼 수 있어요. 성인은 등에 타요. 이 탭에서만 바뀌고, 내 드래곤 기록은 그대로예요.</p>
              <ul className="mt-2 grid gap-1.5">
                {PETS.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {petImage(images, "stand", p.id, 0) && <img src={petImage(images, "stand", p.id, 0)} alt="" className="h-8 w-8 object-contain" />}
                    <b className="w-14 text-xs">{p.name}</b>
                    <span className="flex flex-wrap gap-1">
                      {PET_STAGES.map((label, st) => {
                        const tag = petTag(p.id, st);
                        return <button key={tag} type="button" disabled={busy} aria-pressed={testTag === tag} onClick={() => void test(tag)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${testTag === tag ? "bg-mocha text-white" : "bg-cream text-ink ring-1 ring-line"}`}>{label}</button>;
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>}
      </div>
    </dialog>
  );
}
