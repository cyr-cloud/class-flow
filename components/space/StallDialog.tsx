"use client";

// 학생 천막의 물건 예약과 브랜드 페이지(GAME-309). 실명과 이메일은 어디에도 나오지 않는다
import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { STALL_KIND, stallDay, stallSend, stallWeekend, type StallBoard, type StallBrand } from "@/lib/space/stallModel";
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
  const buy = async () => {
    if (!confirm(`「${i.title}」, 발자국 ${i.price}개로 예약할까요? ${stallSend(i.week)}에 받아요.`)) return;
    setBusy(true); setSay(null);
    try { onBoard((await askStall({ do: "buy", id: i.id, expected: i.price })).board); setSay({ ok: true, text: `예약했어요! 다 만들어서 ${stallSend(i.week)}에 보내 줄게요.` }); footprintsChanged(); } catch (e) { setSay({ ok: false, text: (e as Error).message }); }
    setBusy(false);
  };
  const open = async () => { if (!i.maker) return; setBusy(true); try { setBrand((await askStall({ do: "brand", user: i.maker })).brand ?? null); } catch (e) { setSay({ ok: false, text: (e as Error).message }); } setBusy(false); };
  const short = i.price - board.balance;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="stall-title"
      className="m-auto max-h-[88dvh] w-[min(520px,calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-[#1b1836] p-0 text-white shadow-xl [word-break:keep-all] backdrop:bg-ink/60">
      <div className="flex items-center gap-3 px-6 pb-3 pt-6">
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
          <ul className="mt-3 grid grid-cols-2 gap-3">{brand.items.map((x) => <li key={x.id} className="rounded-2xl bg-white p-3 text-center text-ink">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {x.image && <img src={x.image} alt="" className="mx-auto h-28 object-contain" />}<b className="block">{x.title}</b><small className="text-ink-soft">{x.count}명이 골랐어요</small></li>)}</ul>
          <button type="button" onClick={() => setBrand(null)} className="mt-4 w-full rounded-full bg-white/15 py-3 font-bold">천막으로 돌아가기</button>
        </> : <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="rounded-2xl bg-white p-4 text-center text-ink">{i.image && <img src={i.image} alt={i.title} className="mx-auto max-h-64 object-contain" />}
            <b className="mt-2 block text-xl">{i.title}</b><p className="text-sm text-ink-soft">{STALL_KIND[i.kind]}{i.characterName && `, ${i.characterName}`}</p>{i.about && <p className="mt-1 text-sm">{i.about}</p>}</div>
          <p className="mt-3 text-sm leading-relaxed text-white/80">위 그림을 바탕으로 마을에서 쓸 수 있게 새로 그려요. 다 만든 모습은 조금 다를 수 있어요. {stallWeekend(i.week)} 예약받고 {stallSend(i.week)}에 보내요. 만들지 못하면 발자국을 모두 돌려줘요.</p>
          <p className="mt-3 flex items-center justify-between text-sm"><span>지금까지 {i.count}명 예약</span><b className="text-xl text-[#7df0dc]">👣 {i.price}</b></p>
          {i.mine ? <p className="mt-3 rounded-full bg-white/15 py-3 text-center font-bold">내 물건이에요. 공짜로 받아요</p>
            : i.bought ? <p className="mt-3 rounded-full bg-white/15 py-3 text-center font-bold">예약했어요</p>
            : !i.can ? <p className="mt-3 rounded-full bg-white/15 py-3 text-center font-bold">그 캐릭터가 있어야 예약할 수 있어요</p>
            : <button type="button" disabled={busy || !board.selling || short > 0} onClick={() => void buy()} className="mt-3 w-full rounded-full bg-[#ff8fc4] py-3 text-lg font-bold text-ink disabled:opacity-40">{!board.selling ? "금요일 저녁 6시에 열려요" : short > 0 ? `발자국 ${short}개 모자라요` : "예약하기"}</button>}
          {i.maker && <button type="button" disabled={busy} onClick={() => void open()} className="mt-2 w-full rounded-full bg-white/15 py-3 font-bold">{i.brand} 브랜드 보기</button>}
        </>}
      </div>
    </dialog>
  );
}
