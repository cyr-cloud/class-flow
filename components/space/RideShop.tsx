"use client";

// 발자국 상점의 탈것 칸(GAME-307): 야시장에 나온 탈것을 야시장이 닫힌 날에도 정가로 산다
import { useEffect, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { NIGHT_HOURS } from "@/lib/space/golmok";
import { vehicleImage, vehicleOf, type VehicleId } from "@/lib/space/vehicles";

interface Rides { balance: number; owned: VehicleId[]; goods: { id: VehicleId; price: number }[] }
async function post(body: object): Promise<Rides> {
  const r = await fetch("/api/space/rides", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d.rides as Rides;
}

export default function RideShop({ onBalance }: { onBalance: (n: number) => void }) {
  const [r, setR] = useState<Rides | null>(null);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState("");
  useEffect(() => { let on = true; post({}).then((d) => { if (on) setR(d); }).catch((e: Error) => { if (on) setSay(e.message); }); return () => { on = false; }; }, []);
  const buy = async (id: VehicleId, price: number) => {
    const name = vehicleOf(id)!.name;
    if (!confirm(`${name}, 발자국 ${price}개로 살까요?`)) return;
    setBusy(true); setSay("");
    try { const d = await post({ do: "buy", ride: id, expected: price }); setR(d); onBalance(d.balance); footprintsChanged(); setSay(`${name}, 샀어요! 「내 모습 → 이동」에서 타 보세요.`); }
    catch (e) { setSay((e as Error).message); }
    setBusy(false);
  };
  return (
    <div aria-live="polite">
      <p className="mb-3 text-sm text-ink-soft">야시장({NIGHT_HOURS})에서는 반값이에요.</p>
      {say && <p className="mb-3 rounded-xl bg-cream px-4 py-2 text-sm font-semibold">{say}</p>}
      {!r && !say && <p className="text-sm text-mute">탈것을 꺼내는 중…</p>}
      {r && r.goods.length === 0 && <p className="text-sm text-mute">첫 탈것은 1월 1일 야시장에 나와요.</p>}
      {r && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {r.goods.map((g) => {
          const v = vehicleOf(g.id)!;
          return (
            <li key={g.id} className="flex flex-col rounded-2xl border border-line bg-paper p-3 text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={vehicleImage(g.id)} alt="" className="mx-auto h-28 w-32 object-contain" />
              <b>{v.name}</b><span className="mt-0.5 text-xs text-ink-soft">{v.about}</span>
              <span className="mt-auto pt-2 text-sm font-bold tabular-nums">🐾 {g.price}</span>
              {r.owned.includes(g.id) ? <span className="mt-2 rounded-full bg-cream py-2 text-sm font-bold text-ink-soft">가지고 있어요</span>
                : <button type="button" disabled={busy || r.balance < g.price} onClick={() => void buy(g.id, g.price)} className="mt-2 rounded-full bg-ink py-2 text-sm font-bold text-white disabled:opacity-40">{r.balance < g.price ? `${g.price - r.balance}개 모자라요` : "사기"}</button>}
            </li>
          );
        })}
      </ul>}
    </div>
  );
}
