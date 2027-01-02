"use client";

// 로아의 시장실(GAME-360): 오늘 골목 사람들이 맞힌 만큼 가로등이 켜지는 현황판과 내 단골 도장판.
import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { decoImage, decoItem } from "@/lib/space/decoList";
import { GOLMOK_SHOPS, type GolmokShopId } from "@/lib/space/golmok";
import { boardOf, readBoard, SHOP_IDS, shopRows, toNext, type Lights, type Stamps } from "@/lib/space/golmokHall";

export async function askHall<T>(body: Record<string, unknown>): Promise<T> {
  const r = await fetch("/api/space/golmokhall", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => null);
  if (!r.ok || !j) throw new Error(j?.message ?? "시장실을 열지 못했어요. 잠시 뒤 다시 해 주세요.");
  return j as T;
}
const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const dayName = (d: string) => WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()];

/** 방금 받은 것 한 줄 */
const gotText = (s: Stamps) => `${[s.item && decoItem(s.item)?.name, s.won ? `발자국 ${s.won}개` : ""].filter(Boolean).join(", ")}, 받았어요!${s.item ? " 「내 모습」의 꾸미기에서 쓸 수 있어요." : ""}`;

/** 도장 다섯 칸과 이번 판에서 받을 것 한 줄. 가게 창과 시장실이 같이 쓴다 */
export function StampRow({ shop, stamps, onStamps, compact }: { shop: GolmokShopId; stamps: Stamps; onStamps: (s: Stamps) => void; compact?: boolean }) {
  const s = stamps.shops[shop], b = boardOf(shop, s, stamps.need), gift = [b.item && decoItem(b.item)?.name, b.steps && `발자국 ${stamps.steps ?? 10}개`].filter(Boolean).join(", "), title = stamps.title ?? 20;
  const [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  async function take() {
    setBusy(true); setBad("");
    try { const d = await askHall<{ stamps: Stamps }>({ do: "gift", shop }); onStamps(d.stamps); if (d.stamps.won) footprintsChanged(); } catch (e) { setBad((e as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl px-4 py-3 ${b.ready ? "bg-[#fff1cc]" : "bg-cream"}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {b.item ? <img src={decoImage(b.item)} alt="" draggable={false} className={`h-13 w-14 shrink-0 object-contain ${b.ready ? "" : "opacity-60"}`} /> : <span aria-hidden="true" className="grid h-13 w-14 shrink-0 place-items-center text-3xl">🐾</span>}
      <div className="min-w-0 flex-1 basis-40">
        <p className="text-sm font-bold">{compact ? "단골 도장" : GOLMOK_SHOPS[shop].label}{b.no > 1 && <span className="ml-1.5 rounded-full bg-mocha-tint px-2 py-0.5 text-xs text-mocha-deep">{b.no}번째 판</span>}</p>
        <p className="text-xs text-ink-soft">다 채우면 {gift}</p>
        <p className="mt-1 flex items-center gap-1" role="img" aria-label={`도장 ${stamps.need}칸 중 ${b.filled}칸`}>
          {Array.from({ length: stamps.need }, (_, i) => <span key={i} className={`grid h-5.5 w-5.5 place-items-center rounded-full border text-xs ${i < b.filled ? "border-[#b3402f] bg-[#b3402f] text-paper" : "border-dashed border-mute bg-paper text-transparent"}`}>★</span>)}
          {s.today && <span className="ml-1 whitespace-nowrap text-xs text-ink-soft">오늘 찍음</span>}
        </p>
        <p className="mt-1 text-xs text-mute">{s.n >= title ? "🏅 단골 칭호를 얻었어요" : `단골 칭호까지 도장 ${title - s.n}개`}</p>
      </div>
      {b.ready && <button type="button" disabled={busy} onClick={() => void take()} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-paper disabled:opacity-40">{busy ? "받는 중…" : "선물 받기"}</button>}
      {bad && <p role="alert" className="basis-full text-sm text-mocha-deep">{bad}</p>}
    </div>
  );
}

/** 가게 창 아래의 도장 줄. 문제를 다 풀면(ver가 바뀌면) 다시 읽는다 */
export function ShopStamp({ shop, ver }: { shop: GolmokShopId; ver: number }) {
  const [stamps, setStamps] = useState<Stamps | null>(null);
  useEffect(() => { let on = true; askHall<{ stamps: Stamps }>({ do: "stamps" }).then((d) => { if (on) setStamps(d.stamps); }).catch(() => { /* 도장을 못 읽어도 문제는 풀 수 있다 */ }); return () => { on = false; }; }, [ver]);
  if (!stamps) return null;
  return <div className="mt-4"><StampRow shop={shop} stamps={stamps} onStamps={setStamps} compact />
    <p className="mt-1.5 px-1 text-xs text-mute">{stamps.item || stamps.won ? gotText(stamps) : "세 문제 중 두 문제 이상 맞힌 날에 도장을 하나 찍어 줘요."}</p></div>;
}

export default function GolmokHall({ onClose, onLights }: { onClose: () => void; onLights: (l: Lights) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"board" | "stamps">("board");
  const [lights, setLights] = useState<Lights | null>(null), [stamps, setStamps] = useState<Stamps | null>(null);
  const [bad, setBad] = useState(""), [badStamp, setBadStamp] = useState(""), [busy, setBusy] = useState(false);
  const tellUp = useRef(onLights);
  useEffect(() => { tellUp.current = onLights; }, [onLights]);
  useEffect(() => {
    ref.current?.showModal();
    askHall<{ lights: Lights }>({ do: "see" }).then((d) => { setLights(d.lights); tellUp.current(d.lights); }).catch((e: Error) => setBad(e.message));
    askHall<{ stamps: Stamps }>({ do: "stamps" }).then((d) => setStamps(d.stamps)).catch((e: Error) => setBadStamp(e.message));
  }, []);
  async function take() {
    setBusy(true); setBad("");
    try { const d = await askHall<{ lights: Lights }>({ do: "take" }); setLights(d.lights); tellUp.current(d.lights); if (d.lights.won) footprintsChanged(); } catch (e) { setBad((e as Error).message); } finally { setBusy(false); }
  }
  const rows = lights ? shopRows(lights.shops) : [], most = Math.max(1, ...rows.map((r) => r.n)), high = Math.max(1, ...(lights?.week ?? []).map((d) => d.n));
  const all = !!lights && lights.lit >= lights.lamps, ready = stamps ? SHOP_IDS.filter((k) => boardOf(k, stamps.shops[k], stamps.need).ready).length : 0;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="hall-title"
      className="m-auto max-h-[88dvh] w-[min(720px,calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl [word-break:keep-all] backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 bg-mocha-tint px-6 pb-4 pt-5">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-mocha-deep">골목 마을</p><h2 id="hall-title" className="mt-1 text-2xl font-bold">🏛️ 로아의 시장실</h2></div>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button></div>
        <div role="tablist" aria-label="시장실" className="mt-3 grid grid-cols-2 gap-2">{([["board", "오늘의 골목"], ["stamps", `단골 도장${ready ? ` 🎁 ${ready}` : ""}`]] as const).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full py-2.5 text-sm font-bold ${tab === k ? "bg-ink text-paper" : "bg-paper text-ink-soft"}`}>{t}</button>)}</div>
      </div>
      <div className="px-6 py-5" aria-live="polite">
        {tab === "board" ? (!lights ? <p className="py-6 text-sm text-ink-soft">{bad || "오늘 기록을 모으는 중…"}</p> : <>
          <section aria-label="가로등" className="rounded-2xl bg-[#2b2540] px-4 pb-4 pt-3 text-paper">
            <div className="flex justify-between" role="img" aria-label={`가로등 ${lights.lamps}개 중 ${lights.lit}개 켜짐`}>
              {Array.from({ length: lights.lamps }, (_, i) => <span key={i} className="relative grid w-[10%] place-items-center">
                {i < lights.lit && <span className="absolute -top-1 h-[62%] w-[190%] rounded-full bg-[radial-gradient(closest-side,#ffd877cc,#ffd87700)]" />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/space/golmok/day/gm-lamp.webp" alt="" draggable={false} className={`relative h-20 w-auto sm:h-24 ${i < lights.lit ? "" : "opacity-40 grayscale"}`} /></span>)}
            </div>
            <p className="mt-2 text-center text-lg font-bold">{all ? "골목 가로등이 모두 켜졌어요!" : `가로등 ${lights.lit} / ${lights.lamps}`}</p>
            <p className="text-center text-sm text-paper/80">{all ? `오늘 함께 ${lights.right}문제를 맞혔어요.` : `${toNext(lights)}문제를 더 맞히면 다음 가로등이 켜져요. 모두 켜려면 ${lights.per * lights.lamps}문제예요.`}</p>
          </section>
          <div className={`mt-3 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 ${all && !lights.got && lights.mine ? "bg-[#fff1cc]" : "bg-cream"}`}>
            <p className="min-w-0 flex-1 basis-52 text-sm">{lights.won ? <b>발자국 {lights.won}개를 받았어요!</b> : lights.got ? <b>오늘 보너스는 받았어요. 내일 또 만나요!</b> : all ? (lights.mine ? <b>함께 켜 줘서 고마워요. 발자국 {lights.bonus}개를 가져가세요.</b> : "오늘 골목에서 한 문제라도 맞히면 보너스를 받을 수 있어요.") : <>모두 켜지면 오늘 한 문제라도 맞힌 사람이 여기서 발자국 <b>{lights.bonus}개</b>를 받아요.</>}<span className="block text-ink-soft">내가 오늘 맞힌 문제: {lights.mine}개</span></p>
            {all && !lights.got && lights.mine > 0 && <button type="button" disabled={busy} onClick={() => void take()} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-paper disabled:opacity-40">{busy ? "받는 중…" : `발자국 ${lights.bonus}개 받기`}</button>}
          </div>
          {bad && <p role="alert" className="mt-2 text-sm text-mocha-deep">{bad}</p>}
          {readBoard(lights).length > 0 && <div className="mt-4 rounded-2xl border border-line px-4 py-3 text-sm"><p className="text-xs font-bold text-mocha-deep">로아의 현황판 읽기</p>{readBoard(lights).map((t) => <p key={t} className="mt-1">{t}</p>)}</div>}
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <section aria-label="오늘 곳마다 맞힌 문제"><h3 className="text-sm font-bold">오늘 곳마다 맞힌 문제</h3>
              <ul className="mt-2 grid gap-1.5">{rows.map((r) => <li key={r.id} className="grid grid-cols-[7.5rem_1fr_1.5rem] items-center gap-2 text-xs"><span className="truncate">{r.label}</span><span className="h-3.5 rounded-r bg-gardenia"><span className="block h-full rounded-r bg-mocha" style={{ width: `${(r.n / most) * 100}%` }} /></span><b className="text-right">{r.n}</b></li>)}</ul></section>
            <section aria-label="지난 7일 동안 맞힌 문제"><h3 className="text-sm font-bold">지난 7일 동안 맞힌 문제</h3>
              <ol className="mt-2 flex h-40 items-end gap-2 border-b border-line-strong">{lights.week.map((d, i) => <li key={d.day} className="flex h-full flex-1 flex-col items-center justify-end text-xs" aria-label={`${d.day} ${d.n}문제`}><b>{d.n}</b><span className={`mt-0.5 w-full max-w-9 rounded-t ${i === lights.week.length - 1 ? "bg-mocha" : "bg-line-strong"}`} style={{ height: `${(d.n / high) * 76}%` }} /></li>)}</ol>
              <ol className="mt-1 flex gap-2 text-center text-xs text-ink-soft" aria-hidden="true">{lights.week.map((d, i) => <li key={d.day} className={`flex-1 ${i === lights.week.length - 1 ? "font-bold text-ink" : ""}`}>{i === lights.week.length - 1 ? "오늘" : dayName(d.day)}</li>)}</ol></section>
          </div>
          <p className="mt-4 text-xs text-mute">가게 문제와 길고양이 퀴즈를 더해요. 연습 문제는 세지 않아요. 가로등은 밤 12시에 꺼지고, 골목에 오는 사람이 늘면 필요한 문제 수도 늘어나요.</p>
        </>) : (!stamps ? <p className="py-6 text-sm text-ink-soft">{badStamp || "도장판을 꺼내는 중…"}</p> : <>
          <p className="text-sm text-ink-soft">가게에서 하루 세 문제 중 <b className="text-ink">두 문제 이상</b> 맞히면 도장을 하나 찍어 줘요. <b className="text-ink">{stamps.need}칸</b>을 채울 때마다 선물을 받고 새 도장판이 시작돼요. 모두 {stamps.title ?? 20}개를 모으면 그 가게의 단골 칭호를 얻어요.</p>
          {(stamps.item || stamps.won) && <p role="status" className="mt-3 rounded-2xl bg-[#fff1cc] px-4 py-3 text-sm font-bold">🎁 {gotText(stamps)}</p>}
          <div className="mt-3 grid gap-2 sm:grid-cols-2">{SHOP_IDS.map((k) => <StampRow key={k} shop={k} stamps={stamps} onStamps={setStamps} />)}</div>
        </>)}
      </div>
    </dialog>
  );
}
