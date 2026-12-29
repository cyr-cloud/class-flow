"use client";

// 골목 야시장 노점(GAME-279): 금 · 토 · 일 저녁 6시~자정에만 새 옷을 반값에 판다.
import { useEffect, useRef, useState } from "react";
import { tellProfileChanged } from "@/lib/characters/mine";
import { footprintsChanged } from "@/lib/footprints/changed";
import { nightMarketNext } from "@/lib/space/golmok";
import type { NightItem, NightMarket } from "@/lib/space/nightMarket";

async function post(body: object): Promise<NightMarket> {
  const r = await fetch("/api/space/nightmarket", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d.market as NightMarket;
}

export default function NightMarketDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [m, setM] = useState<NightMarket | null>(null);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => { ref.current?.showModal(); post({}).then(setM).catch((e: Error) => setSay({ ok: false, text: e.message })); }, []);
  const buy = async (i: NightItem) => {
    if (!confirm(`${i.name}의 ${i.label}을 발자국 ${i.now}개로 살까요?`)) return;
    setBusy(true); setSay(null);
    try {
      setM(await post({ do: "buy", character: i.character, costume: i.costume, expected: i.now }));
      setSay({ ok: true, text: `${i.name}의 ${i.label}을 샀어요! 「내 모습」에서 갈아입어 보세요.` }); footprintsChanged(); tellProfileChanged();
    } catch (e) { setSay({ ok: false, text: (e as Error).message }); void post({}).then(setM).catch(() => {}); }
    setBusy(false);
  };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="night-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[88dvh] overflow-auto rounded-3xl border-0 bg-[#1b1836] p-0 text-white shadow-xl backdrop:bg-ink/60">
      <div className="flex items-start justify-between px-6 pb-3 pt-6">
        <div>
          <p className="text-xs font-bold text-[#7df0dc]">골목 마을 야시장</p>
          <h2 id="night-title" className="mt-1 text-2xl font-bold">🏮 야시장 옷 노점</h2>
          <p className="mt-1 text-sm text-white/80">금 · 토 · 일 저녁 6시부터 자정까지만 <b className="text-[#ff8fc4]">반값</b>이에요. 발자국 상점에서도 팔지만 더 비싸요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-white/15">✕</button>
      </div>
      <div className="px-6 pb-6" aria-live="polite">
        {m && <p className="mb-3 text-sm font-semibold">내 발자국 <span aria-hidden="true" className="inline-grid h-6 w-6 place-items-center rounded-full bg-white/90 text-sm">👣</span> <b className="tabular-nums">{m.balance.toLocaleString()}</b></p>}
        {say && <p role={say.ok ? undefined : "alert"} className={`mb-3 rounded-xl px-4 py-2 text-sm font-semibold ${say.ok ? "bg-[#7df0dc] text-ink" : "bg-white/15"}`}>{say.text}</p>}
        {!m && !say && <p className="text-sm text-white/70">노점을 여는 중…</p>}
        {m && !m.open && <p className="mb-3 rounded-xl bg-white/10 px-4 py-2 text-sm">🏮 오픈 준비 중이에요. 다음 야시장은 <b className="text-[#7df0dc]">{nightMarketNext()}</b>에 열려요.</p>}
        {m && m.open && m.items.length === 0 && <p className="text-sm text-white/70">오늘 나온 물건이 없어요.</p>}
        {m && <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {m.items.map((i) => (
            <li key={`${i.character}-${i.costume}`} className="flex flex-col rounded-2xl border border-[#ff8fc4]/60 bg-white/5 p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {i.image ? <img src={i.image} alt={`${i.name} ${i.label}`} className="mx-auto h-36 w-36 object-contain" /> : <span aria-hidden="true" className="grid h-36 place-items-center text-5xl">❔</span>}
              <b className="mt-1">{i.name}</b>
              <span className="text-xs text-white/75">{i.label}</span>
              <span className="mt-1 text-sm"><s className="text-white/60">{i.price}</s> <span aria-hidden="true" className="inline-grid h-6 w-6 place-items-center rounded-full bg-white/90 text-sm">👣</span> <b className="text-lg text-[#7df0dc]">{i.now}</b></span>
              {i.owned ? <span className="mt-2 rounded-full bg-white/15 py-2 text-sm font-bold">가지고 있어요</span>
                : i.mine ? <button type="button" disabled={busy || !m.open || m.balance < i.now} onClick={() => void buy(i)} className="mt-2 rounded-full bg-[#ff8fc4] py-2 text-sm font-bold text-ink disabled:opacity-40">{!m.open ? "닫혀 있어요" : m.balance < i.now ? `발자국 ${i.now - m.balance}개 모자라요` : "반값에 사기"}</button>
                : <span className="mt-2 text-xs text-white/75">그 캐릭터가 있어야 살 수 있어요</span>}
            </li>
          ))}
        </ul>}
      </div>
    </dialog>
  );
}
