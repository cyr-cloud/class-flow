"use client";

// 골목 마을 가게 문제(GAME-275, 2026-12-23 사용자 「가게 문제 만들기」 → 질문지 「이대로 좋아」 · 「3문제 · 2개씩」 · 「대표 캐릭터면 2배」).
// 빵집: 표를 보고 구울 양 정하기 · 카페: 주문 표를 걸러 답 줄 찾기 · 꽃집: 그래프를 그려 보고 고르기.
// 탐정 · 퍼즐 카페: SQL(GAME-280) → GolmokSql.
// 서점 · 정비소: 여러 줄 고르기(한 번 더 기회) · 식당: 두 표를 번호로 잇기 → GolmokTidy(GAME-276).
// 답은 숫자 하나. 정답 범위와 해설은 DB에만 있고 답한 뒤에야 온다(golmok_shop_item). 학생이 쓴 글은 없다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { GOLMOK_SHOPS, type GolmokShopId } from "@/lib/space/golmok";
import { KIDS, kidPosition } from "@/lib/space/kids";
import DataChart from "./DataChart";
import { ShopStamp } from "./GolmokHall";
import { Detective, Puzzle } from "./GolmokSql";
import { Join, Tidy } from "./GolmokTidy";
import { call, go, label, pill, Table, type Cell, type Filter, type Item, type Shop } from "./golmokShopKit";

/** 빵집: 표와 조건을 보고 답을 숫자로 쓴다(2026-12-24 열 가지 패턴). 예전 문제는 5개씩 늘리고 줄인다 */
function Bakery(props: { item: Item; busy: boolean; answer: (n: number) => void }) {
  return props.item.data.goal ? <Count {...props} /> : <Bake {...props} />;
}
function Count({ item, busy, answer }: { item: Item; busy: boolean; answer: (n: number) => void }) {
  const d = item.data, done = item.pick !== undefined;
  const [text, setText] = useState("");
  const n = /^\d{1,3}$/.test(text.trim()) ? Number(text) : null;
  return <>
    <p className="mt-3 rounded-xl bg-gardenia px-3 py-2 text-sm text-ink-soft">{d.rule}</p>
    <Table data={d} rows={d.rows.map((cells, i) => ({ cells, no: i + 1 }))} mark={item.mark} />
    {done ? <p className="mt-4 font-bold">내 답 {item.pick}{d.unit}</p> : <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (n !== null && !busy) answer(n); }}>
      <label className="flex items-center gap-2 font-bold">내 답<input value={text} onChange={(e) => setText(e.target.value)} inputMode="numeric" autoComplete="off" maxLength={3} className="w-24 rounded-xl border border-line-strong bg-paper px-3 py-2 text-center text-xl font-bold" /></label><b>{d.unit}</b>
      <button type="submit" className="ml-auto rounded-full bg-ink px-6 py-2.5 font-bold text-paper disabled:opacity-40" disabled={busy || n === null}>답하기</button>
    </form>}
  </>;
}
function Bake({ item, busy, answer }: { item: Item; busy: boolean; answer: (n: number) => void }) {
  const d = item.data, done = item.pick !== undefined, step = d.step ?? 5, max = d.max ?? 100;
  const [n, setN] = useState(item.pick ?? Number(d.start ?? 0));
  const btn = "grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-paper text-xl disabled:opacity-40";
  return <>
    <Table data={d} rows={d.rows.map((cells, i) => ({ cells, no: i + 1 }))} mark={item.mark} />
    <p className={label}>{done ? "내가 구운 양" : "구울 양 정하기"}</p>
    <div className="mt-2 flex items-center justify-center gap-5 rounded-2xl bg-cream py-3">
      <button type="button" className={btn} disabled={done || n <= 0} aria-label={`${step}개 줄이기`} onClick={() => setN((v) => Math.max(0, v - step))}>−</button>
      <strong className="min-w-28 text-center text-3xl" aria-live="polite">{n}{d.unit}</strong>
      <button type="button" className={btn} disabled={done || n >= max} aria-label={`${step}개 늘리기`} onClick={() => setN((v) => Math.min(max, v + step))}>＋</button>
    </div>
    {!done && <button type="button" className={go} disabled={busy} onClick={() => answer(n)}>이만큼 굽기</button>}
  </>;
}

/** 카페: 조건 버튼으로 거르고 줄을 세워 답이 되는 주문을 누른다 */
function Order({ item, busy, answer }: { item: Item; busy: boolean; answer: (n: number) => void }) {
  const d = item.data, done = item.pick !== undefined, filters = d.filters ?? [], sorts = d.sorts ?? [];
  const [on, setOn] = useState<Record<string, number>>({});
  const [sort, setSort] = useState(0);
  const [pick, setPick] = useState<number | null>(item.pick ?? null);
  const test = (f: Filter, r: Cell[]) => f.op === "=" ? r[f.col] === f.val : f.op === ">=" ? r[f.col] >= f.val : r[f.col] < f.val;
  const s = sorts[sort];
  const rows = d.rows.map((cells, i) => ({ cells, no: i + 1 })).filter((r) => Object.values(on).every((i) => test(filters[i], r.cells)))
    .sort((a, b) => (s ? (a.cells[s.col] < b.cells[s.col] ? -s.dir : a.cells[s.col] > b.cells[s.col] ? s.dir : 0) : 0));
  const chosen = pick === null ? null : d.rows[pick - 1];
  return <>
    <p className={label}>골라내기</p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">{filters.map((f, i) => <button key={i} type="button" className={pill(on[f.group] === i)} aria-pressed={on[f.group] === i}
      onClick={() => setOn((v) => { const w = { ...v }; if (w[f.group] === i) delete w[f.group]; else w[f.group] = i; return w; })}>{f.label}</button>)}</div>
    <p className={label}>줄 세우기</p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">{sorts.map((o, i) => <button key={i} type="button" className={pill(sort === i)} aria-pressed={sort === i} onClick={() => setSort(i)}>{o.label}</button>)}</div>
    <p className={label}>주문 {rows.length}건 <span className="font-normal text-mute">(전체 {d.rows.length}건)</span></p>
    <Table data={d} rows={rows} mark={item.mark} pick={pick} onPick={done ? undefined : setPick} />
    {rows.length === 0 && <p className="mt-2 text-sm text-mute">조건에 맞는 주문이 없어요.</p>}
    {!done && <button type="button" className={go} disabled={busy || pick === null} onClick={() => pick !== null && answer(pick)}>{chosen ? `${chosen[0]} ${chosen[1]}, 이걸로 답하기` : "답이 되는 줄을 누르세요"}</button>}
  </>;
}

/** 꽃집: 그래프를 하나씩 그려 보고 부탁에 맞는 것을 고른다 */
function Draw({ item, busy, answer }: { item: Item; busy: boolean; answer: (n: number) => void }) {
  const d = item.data, done = item.pick !== undefined, charts = d.charts ?? [];
  const [at, setAt] = useState<number | null>(item.pick ?? null);
  return <>
    <Table data={d} rows={d.rows.map((cells, i) => ({ cells, no: i + 1 }))} />
    <p className={label}>{done ? "다른 그래프도 눌러 볼 수 있어요" : "그래프로 그려 보기"}</p>
    <div className="mt-1.5 flex flex-wrap gap-1.5">{charts.map((c, i) => <button key={i} type="button" className={pill(at === i + 1)} aria-pressed={at === i + 1} onClick={() => setAt(i + 1)}>{c.label}{done && item.lo === i + 1 ? " ✓" : ""}</button>)}</div>
    {at !== null && charts[at - 1] && <div className="mt-3"><DataChart chart={charts[at - 1]} /></div>}
    {!done && <button type="button" className={go} disabled={busy || at === null} onClick={() => at !== null && answer(at)}>{at === null ? "그래프를 눌러 그려 보세요" : "이 그래프로 보여 주기"}</button>}
  </>;
}

function verdict(shop: GolmokShopId, it: Item): string {
  if (shop === "book") return it.correct ? "장부가 깨끗해졌어요!" : "장부를 다시 볼까요?";
  if (shop === "detective") return it.correct ? "단서를 찾았어요!" : `아쉬워요. 답은 ${it.lo?.toLocaleString()}${it.data.unit}${/[가-힣]$/.test(it.data.unit ?? "") && (it.data.unit!.charCodeAt(it.data.unit!.length - 1) - 0xac00) % 28 === 0 ? "예요" : "이에요"}`;
  if (shop === "puzzle") return it.correct ? "마지막 조각까지 맞았어요!" : "이런 순서였어요";
  if (shop === "garage") return it.correct ? "꼼꼼하게 찾아냈네요!" : "기록을 다시 볼까요?";
  if (shop === "food" && it.data.goal) return it.correct ? "바로 그거예요!" : `아쉬워요. 답은 ${it.lo}${it.data.unit}${it.data.unit === "번" ? "이에요" : "예요"}`.replace("그릇예요", "그릇이에요");
  if (shop === "food") { const gap = (it.pick ?? 0) - (it.lo ?? 0), u = it.data.unit; return it.correct ? "딱 맞게 준비했어요!" : gap < 0 ? `${it.data.ing} ${-gap}${u} 모자라요` : `${it.data.ing} ${gap}${u} 남아요`; }
  if (shop === "bakery" && it.data.goal) return it.correct ? "딱 맞았어요!" : `아쉬워요. 답은 ${it.lo}${it.data.unit}${it.data.unit === "번" || it.data.unit === "판" ? "이에요" : "예요"}`;
  if (shop !== "bakery") return it.correct ? (shop === "cafe" ? "찾았어요!" : "한눈에 보여요!") : shop === "cafe" ? "조건을 다시 볼까요?" : "보고 싶은 게 잘 안 보여요";
  const gap = (it.pick ?? 0) - (it.data.come ?? 0);
  return it.correct ? "딱 좋아요!" : gap < 0 ? `손님 ${-gap}명이 빈손으로 돌아갔어요` : `${gap}개가 남았어요`;
}

const PLAY = { bakery: Bakery, cafe: Order, flower: Draw, book: Tidy, garage: Tidy, food: Join, detective: Detective, puzzle: Puzzle };

export default function GolmokShop({ shop, onClose }: { shop: GolmokShopId; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<Shop | null>(null);
  const [error, setError] = useState("");
  const [at, setAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const info = GOLMOK_SHOPS[shop];
  // 문제는 가게 주인이 아니라 그 가게 꼬마가 낸다(GAME-301, 2026-12-29 사용자 「문제 내는 것도 재이가 아니라 꼬마로 바꿔줘」)
  const kid = KIDS.find((k) => k.id === shop);
  useEffect(() => { ref.current?.showModal(); }, []);
  useEffect(() => {
    let live = true;
    call(shop, { do: "today" }).then((j) => { if (live) setState(j.shop); }).catch((e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [shop]);

  const today = state?.items ?? [], prac = state?.practice ?? null;
  const open = today.findIndex((i) => i.pick === undefined);
  const idx = at ?? (open === -1 ? (prac ? 3 : Math.max(0, today.length - 1)) : open);   // 0~2 오늘 문제, 3 연습
  const item = idx === 3 ? prac : today[idx];
  const done = item?.pick !== undefined;

  async function answer(n: number) {
    if (!item || busy || done) return;
    setBusy(true); setError("");
    try {
      const r: Item = (await call(shop, { do: "answer", slot: item.slot, pick: n })).result;
      setState((s) => s && (r.slot === 0 ? { ...s, practice: r } : { ...s, items: s.items.map((i) => (i.slot === r.slot ? r : i)) }));
      setAt(r.slot === 0 ? 3 : r.slot - 1);
      if (r.won) footprintsChanged();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function more() {
    setBusy(true); setError("");
    try { const j = await call(shop, { do: "practice" }); setState((s) => s && { ...s, practice: j.item }); setAt(3); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  const tab = (n: number, text: string) => <button key={n} type="button" aria-pressed={n === idx} onClick={() => setAt(n)} className={`rounded-full border px-3 py-1 text-xs font-bold ${n === idx ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>{text}</button>;
  const Play = PLAY[shop];

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="golmok-shop-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-mocha-tint px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">골목 마을</p>
          <h2 id="golmok-shop-title" className="mt-1 text-2xl font-bold">{info.label}</h2>
          <p className="mt-1 text-sm text-ink-soft">{info.lead}</p>
          <p className="mt-1 text-xs font-bold text-mocha-deep">🏮 골목 마을 캐릭터를 대표로 두고 풀면 발자국 2배</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      {!state ? <p className="px-6 py-6 text-sm text-ink-soft">{error || "가게 문을 여는 중…"}</p> : (
        <div className="px-6 py-5">
          <div className="flex flex-wrap items-center gap-2">
            {today.map((i, n) => tab(n, `문제 ${n + 1}${i.pick !== undefined ? (i.correct ? " ⭕" : " ❌") : ""}`))}
            {prac && tab(3, "연습")}
            <span className="ml-auto text-xs text-mute">맞히면 발자국 {state.reward}, 오늘 {today.reduce((s, i) => s + (i.gained ?? 0), 0)}개</span>
          </div>
          {item ? <>
            <div className="mt-4 flex items-center gap-3 rounded-2xl bg-cream px-4 py-3">
              <span aria-hidden="true" className="h-20 w-[72px] shrink-0 bg-no-repeat" style={{ backgroundImage: `url(/space/golmok/kids/${shop}.webp)`, backgroundSize: "400% 400%", backgroundPosition: kidPosition(done && item.correct ? 3 : 0) }} />
              <div><p className="text-xs font-bold text-mocha-deep">{kid?.name}{item.slot === 0 ? ", 연습(발자국 없음)" : ""}</p><p className="font-bold">{item.ask}</p></div>
            </div>
            <Play key={`${item.slot}${item.id}`} item={item} busy={busy} answer={answer} />
            {done && <div role="status" className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm">
              <p className="font-bold">{item.correct ? "⭕" : "❌"} {verdict(shop, item)}{item.gained ? `, 발자국 ${item.gained}개${item.again ? "(두 번째에 맞혀서 절반)" : ""}` : ""}</p>
              {item.note && <p className="mt-1">{item.note}</p>}
              <p className="mt-1 text-ink-soft">{item.why}</p>
              {item.tip && <p className="mt-1 text-ink-soft">💡 {item.tip}</p>}
            </div>}
            {done && open !== -1 && <button type="button" className={go} onClick={() => setAt(open)}>다음 문제</button>}
          </> : <p className="mt-4 text-sm text-mute">준비된 문제가 없어요.</p>}
          {open === -1 && today.length === 3 && (!prac || prac.pick !== undefined) && <button type="button" disabled={busy} onClick={more} className="mt-4 rounded-full border border-mocha px-3 py-1.5 text-xs font-bold text-mocha-deep hover:bg-mocha-tint">연습 문제 하나 더 (발자국 없음)</button>}
          <ShopStamp shop={shop} ver={today.filter((i) => i.pick !== undefined).length} />
          {error && <p className="mt-3 text-sm text-mocha-deep" role="alert">{error}</p>}
        </div>
      )}
    </dialog>
  );
}
