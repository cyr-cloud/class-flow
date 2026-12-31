"use client";

// 학생 천막의 물건 예약과 브랜드 페이지(GAME-309). 실명과 이메일은 어디에도 나오지 않는다
import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { STALL_KIND, STALL_LIST, stallMix, stallDay, stallSend, stallWeekend, type StallBoard, type StallBrand, type StallPiece } from "@/lib/space/stallModel";
import { askStall } from "./stallClient";

export const BrandLogo = ({ src, size = 28 }: { src?: string | null; size?: number }) => <span aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.56 }} className="inline-grid shrink-0 place-items-center overflow-hidden rounded-full border-2 border-[#c9a24a] bg-mocha">
  {/* eslint-disable-next-line @next/next/no-img-element */}
  {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : "🐾"}</span>;

export default function StallDialog({ id, board, onBoard, onClose }: { id: number; board: StallBoard; onBoard: (b: StallBoard | null) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [brand, setBrand] = useState<StallBrand | null>(null), [busy, setBusy] = useState(false), [say, setSay] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const i = board.stalls.find((s) => s.id === id);
  if (!i) return null;
  const buy = async (p: StallPiece) => {
    if (!confirm(`「${p.title}」, 발자국 ${p.price}개로 예약할까요? ${stallSend(i.week)}에 받아요.`)) return;
    setBusy(true); setSay(null);
    try { onBoard((await askStall({ do: "buy", id: p.id, expected: p.price })).board); setSay({ ok: true, text: `「${p.title}」 예약했어요! 다 만들어서 ${stallSend(i.week)}에 보내 줄게요.` }); footprintsChanged(); } catch (e) { setSay({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  };
  const open = async () => { if (!i.maker) return; setBusy(true); try { setBrand((await askStall({ do: "brand", user: i.maker })).brand ?? null); } catch (e) { setSay({ ok: false, text: (e as Error).message }); } setBusy(false); };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="stall-title"
      className="m-auto max-h-[88dvh] w-[min(680px,calc(100vw-24px))] overflow-auto [scrollbar-color:#7d74a6_#1b1836] rounded-3xl border-0 bg-[#1b1836] p-0 text-white shadow-xl [word-break:keep-all] backdrop:bg-ink/60">
      <div className="sticky top-0 z-10 flex items-center gap-3 bg-[#1b1836] px-6 pb-3 pt-6">
        <BrandLogo src={brand ? brand.logoImage : i.logoImage} size={52} />
        <div className="min-w-0 flex-1"><p className="text-xs font-bold text-[#7df0dc]">{brand ? "브랜드" : "학생이 연 천막"}</p><h2 id="stall-title" className="truncate text-2xl font-bold">{i.brand}</h2></div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-white/15">✕</button>
      </div>
      <div className="px-6 pb-6" aria-live="polite">
        {say && <p role={say.ok ? undefined : "alert"} className={`mb-3 rounded-xl px-4 py-2 text-sm font-semibold ${say.ok ? "bg-[#7df0dc] text-ink" : "bg-white/15"}`}>{say.text}</p>}
        {brand ? <>
          {brand.about && <p className="text-white/85">{brand.about}</p>}
          <p className="mt-1 text-sm text-white/75">{brand.users ? `${brand.users}명이 이 브랜드의 물건을 쓰고 있어요.` : "첫 물건을 준비하고 있어요."}</p>
          {brand.next && <p className="mt-2 rounded-xl bg-white/10 px-4 py-2 text-sm font-bold">🏮 천막 여는 날: {stallDay(brand.next)} 금요일 저녁 6시</p>}
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">{brand.items.flatMap((it) => it.pieces).map((x) => <li key={x.id} className="rounded-2xl bg-white p-3 text-center text-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.image && <img src={x.image} alt="" className="mx-auto h-28 object-contain" />}<b className="block">{x.title}</b><small className="text-ink-soft">{x.count}명이 골랐어요</small></li>)}</ul>
          <button type="button" onClick={() => setBrand(null)} className="mt-4 w-full rounded-full bg-white/15 py-3 font-bold">천막으로 돌아가기</button>
        </> : <>
          <p className="text-lg font-bold">{i.title} <span className="text-sm font-semibold text-[#7df0dc]">{stallMix(i.pieces)}</span></p>{i.about && <p className="text-sm text-white/85">{i.about}</p>}
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">{i.pieces.map((p) => { const short = p.price - board.balance; return <li key={p.id} className="flex flex-col rounded-2xl bg-white p-3 text-center text-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image && <img src={p.image} alt={p.title} className="mx-auto h-40 max-w-full object-contain" />}
            <b className="mt-1">{p.title}</b><small className="text-ink-soft">{p.characterName ? `${p.characterName}의 옷` : STALL_KIND[p.kind]}, {p.count}명 예약</small>
            <span className="mt-auto pt-1 text-sm">👣 <s className="text-mute">{STALL_LIST[p.kind]}</s> <b className="text-lg text-[#b3402f]">{p.price}</b> <small className="font-bold">반값</small></span>
            {i.mine ? <span className="mt-1 rounded-full bg-cream py-2 text-sm font-bold">내 물건</span>
              : p.bought ? <span className="mt-1 rounded-full bg-cream py-2 text-sm font-bold">예약했어요</span>
              : !p.can ? <span className="mt-1 text-xs text-ink-soft">그 캐릭터가 있어야 예약할 수 있어요</span>
              : <button type="button" disabled={busy || !board.selling || short > 0} onClick={() => void buy(p)} className="mt-1 rounded-full bg-[#ff8fc4] py-2 text-sm font-bold disabled:opacity-40">{!board.selling ? "금요일 저녁 6시부터" : short > 0 ? `${short}개 모자라요` : "예약하기"}</button>}
          </li>; })}</ul>
          {i.mine && <p className="mt-3 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-bold">{i.count ? `${i.count}개 팔렸어요! ${stallSend(i.week)}에 세 개를 모두 받아요.` : "하나라도 팔리면 세 개를 모두 만들어서 나에게도 보내요."}</p>}
          <p className="mt-3 text-sm leading-relaxed text-white/80">그림을 바탕으로 마을에서 쓸 수 있게 새로 그려요. 다 만든 모습은 조금 다를 수 있어요. {stallWeekend(i.week)} 예약받고 {stallSend(i.week)}에 보내요. 만들지 못하면 발자국을 모두 돌려줘요.</p>
          {i.maker && <button type="button" disabled={busy} onClick={() => void open()} className="mt-2 w-full rounded-full bg-white/15 py-3 font-bold">{i.brand} 브랜드 보기</button>}
        </>}
      </div>
    </dialog>
  );
}
