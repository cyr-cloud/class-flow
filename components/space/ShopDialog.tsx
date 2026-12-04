"use client";

// 광장 할인마트 (GAME-72). 직업 의상·크리스마스 의상(GAME-86)을 발자국으로 산다. 신상(나온 지 7일)은 「파격세일」 20% 할인(정가의 80%).
// 내 캐릭터의 의상만 살 수 있다. 산 의상은 마을 「내 모습」에서 갈아입는다.

import { useEffect, useRef, useState } from "react";
import { tellProfileChanged } from "@/lib/characters/mine";
import { footprintsChanged } from "@/lib/footprints/changed";
import type { Shop, ShopItem } from "@/lib/space/shop";

const UNTIL = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/shop", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

export default function ShopDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [shop, setShop] = useState<Shop | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState("");
  useEffect(() => {
    ref.current?.showModal();
    post<{ shop: Shop }>({}).then((d) => setShop(d.shop)).catch((e: Error) => setError(e.message));
  }, []);
  const buy = async (i: ShopItem) => {
    if (!confirm(`${i.name}의 ${i.label}을 발자국 ${i.now}개로 살까요?`)) return;
    setBusy(`${i.character}-${i.costume}`); setError(""); setDone("");
    try {
      const d = await post<{ shop: Shop }>({ do: "buy", character: i.character, costume: i.costume });
      setShop(d.shop); setDone(`${i.name}의 ${i.label}을 샀어요! 「내 모습」에서 갈아입어 보세요.`);
      footprintsChanged(); tellProfileChanged();
    } catch (e) { setError((e as Error).message); }
    setBusy(null);
  };
  const sale = shop?.items.some((i) => i.saleUntil);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="shop-title"
      className="m-auto w-[min(640px,calc(100vw-24px))] max-h-[88dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#fde8d9] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중앙 광장</p>
          <h2 id="shop-title" className="mt-1 flex items-center gap-2 text-2xl font-bold">🛍️ 할인마트 {sale && <span className="rounded-full bg-[#e0392b] px-2.5 py-0.5 text-xs font-black text-white motion-safe:animate-pulse">파격세일</span>}</h2>
          <p className="mt-1 text-sm text-ink-soft">새로 나온 의상은 일주일 동안 <b className="text-[#b3261e]">20% 할인</b>! 내가 모은 캐릭터의 의상만 진열돼요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="px-6 py-5" aria-live="polite">
        {shop && <p className="mb-3 text-sm font-semibold">내 발자국 <b className="tabular-nums">🐾 {shop.balance.toLocaleString()}</b></p>}
        {done && <p className="mb-3 rounded-xl bg-[#eef6e8] px-4 py-2 text-sm font-semibold">{done}</p>}
        {error && <p role="alert" className="mb-3 text-sm text-mocha-deep">{error}</p>}
        {!shop && !error && <p className="text-sm text-mute">진열대를 채우는 중…</p>}
        {shop && shop.items.length === 0 && <p className="text-sm text-mute">아직 살 수 있는 의상이 없어요. 캐릭터를 모으면 그 캐릭터의 의상이 진열돼요.</p>}
        {shop && shop.items.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {shop.items.map((i) => (
              <li key={`${i.character}-${i.costume}`} className={`relative flex flex-col rounded-2xl border p-3 text-center ${i.mine ? "border-line bg-paper" : "border-line bg-cream opacity-70"}`}>
                {i.saleUntil && <span className="absolute left-2 top-2 rounded-full bg-[#e0392b] px-2 py-0.5 text-[11px] font-black text-white">파격세일 20% 할인</span>}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.image ? <img src={i.image} alt="" className="mx-auto h-28 w-28 object-contain" /> : <span aria-hidden="true" className="text-5xl">{i.costume === "job" ? "💼" : "🎄"}</span>}
                <b className="mt-1 text-sm">{i.name}</b>
                <span className="text-xs text-mute">{i.label}</span>
                <span className="mt-1 text-sm">
                  {i.now < i.price && <s className="mr-1 text-xs text-mute">🐾 {i.price}</s>}
                  <b className={i.now < i.price ? "text-[#b3261e]" : ""}>🐾 {i.now}</b>
                </span>
                {i.saleUntil && <span className="text-[11px] text-mute">{UNTIL.format(new Date(i.saleUntil))}까지</span>}
                <button type="button" disabled={i.owned || !i.mine || busy !== null || (shop.balance < i.now)} onClick={() => void buy(i)}
                  className="mt-2 rounded-full bg-ink px-3 py-1.5 text-xs font-bold text-white disabled:bg-gardenia disabled:text-mute">
                  {i.owned ? "가지고 있어요" : !i.mine ? "캐릭터가 있어야 해요" : shop.balance < i.now ? "발자국이 모자라요" : busy === `${i.character}-${i.costume}` ? "사는 중…" : "사기"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
