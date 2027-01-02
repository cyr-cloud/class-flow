"use client";

// 골목의 시계탑, 뽑기, 벽화 창(GAME-362). 발자국은 뽑기(SQL 빈칸 맞히기)에서만 준다.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { nightMarketNext, nightMarketOn } from "@/lib/space/golmok";
import type { Lights } from "@/lib/space/golmokHall";
import { flowers, type GolmokToy } from "@/lib/space/golmokToys";
import { askHall } from "./GolmokHall";
import { caseSound } from "./caseSound";
import { call, type Item, type Shop } from "./golmokShopKit";

const WEEK = ["일", "월", "화", "수", "목", "금", "토"], BTN = "rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-paper";
const korea = () => new Date(Date.now() + 9 * 3600_000);

function Clock() {
  const [now, setNow] = useState(korea);
  useEffect(() => { const t = setInterval(() => setNow(korea()), 1000); return () => clearInterval(t); }, []);
  const h = now.getUTCHours(), m = now.getUTCMinutes(), s = now.getUTCSeconds(), left = 1440 - h * 60 - m;
  const hand = (deg: number, len: number, w: number, c: string) => <line x1="50" y1="50" x2={50 + len * Math.sin((deg * Math.PI) / 180)} y2={50 - len * Math.cos((deg * Math.PI) / 180)} stroke={c} strokeWidth={w} strokeLinecap="round" />;
  return <div className="text-center">
    <svg viewBox="0 0 100 100" className="mx-auto h-52 w-52" role="img" aria-label={`지금 ${h}시 ${m}분`}>
      <circle cx="50" cy="50" r="47" fill="#f7ecd6" stroke="#3f4a33" strokeWidth="5" />
      {Array.from({ length: 12 }, (_, i) => <line key={i} x1="50" y1="8" x2="50" y2={i % 3 ? 12 : 15} stroke="#7a5230" strokeWidth={i % 3 ? 1.5 : 3} transform={`rotate(${i * 30} 50 50)`} />)}
      {hand((h % 12) * 30 + m / 2, 24, 4.5, "#3b2a1a")}{hand(m * 6, 34, 3, "#3b2a1a")}{hand(s * 6, 37, 1, "#b4472e")}<circle cx="50" cy="50" r="3" fill="#3b2a1a" />
    </svg>
    <p className="mt-3 text-2xl font-bold tabular-nums">{h < 12 ? "오전" : "오후"} {h % 12 || 12}시 {m}분</p>
    <ul className="mt-4 grid gap-2 text-left text-sm sm:grid-cols-2">
      <li className="rounded-2xl bg-cream px-4 py-3"><b className="block">🏮 야시장</b>{nightMarketOn() ? "지금 열려 있어요. 자정에 닫아요." : `다음은 ${nightMarketNext()}에 열려요.`}</li>
      <li className="rounded-2xl bg-cream px-4 py-3"><b className="block">🌙 가게의 새 문제</b>밤 12시에 바뀌어요. {left >= 60 ? `${Math.floor(left / 60)}시간 ` : ""}{left % 60}분 남았어요.</li>
    </ul>
    <button type="button" className={`${BTN} mt-4`} onClick={() => [659, 523, 587, 392].forEach((f, i) => setTimeout(() => caseSound.bell(f), i * 420))}>🔔 종 울려 보기</button>
  </div>;
}

/** SQL 빈칸 맞히기: 하루 세 문제(쉬움, 보통, 어려움)와 연습. 정답과 해설은 답한 뒤에야 온다(DB golmok_shop_item) */
function Blank() {
  const [shop, setShop] = useState<Shop | null>(null), [bad, setBad] = useState(""), [busy, setBusy] = useState(false), [at, setAt] = useState<number | null>(null);
  useEffect(() => { let on = true; call("blank", { do: "today" }).then((j) => { if (on) setShop(j.shop); }).catch((e: Error) => { if (on) setBad(e.message); }); return () => { on = false; }; }, []);
  if (!shop) return <p className="text-sm text-ink-soft" role={bad ? "alert" : "status"}>{bad || "캡슐을 채우는 중…"}</p>;
  const today = shop.items, open = today.findIndex((i) => i.pick === undefined), idx = at ?? (open >= 0 ? open : shop.practice ? 3 : 2), it: Item | null | undefined = idx === 3 ? shop.practice : today[idx], done = it?.pick !== undefined, words = it?.data.options ?? [];
  const put = (r: Item) => { setShop((s) => s && (r.slot === 0 ? { ...s, practice: r } : { ...s, items: s.items.map((i) => (i.slot === r.slot ? r : i)) })); setAt(r.slot === 0 ? 3 : r.slot - 1); };
  const run = async (f: () => Promise<void>) => { setBusy(true); setBad(""); try { await f(); } catch (e) { setBad((e as Error).message); } finally { setBusy(false); } };
  const answer = (n: number) => run(async () => { const r: Item = (await call("blank", { do: "answer", slot: it!.slot, pick: n })).result; put(r); if (r.correct) caseSound.right(); else caseSound.wrong(); if (r.won) footprintsChanged(); });
  const more = () => run(async () => put((await call("blank", { do: "practice" })).item));
  const [head, tail] = (it?.data.sql ?? "").split("____"), word = done ? words[it!.lo! - 1] : "";
  return <div>
    <p className="text-sm text-ink-soft">빈칸에 들어갈 말이 든 캡슐을 골라요. 하루 세 문제예요.</p>
    <div className="mt-3 flex flex-wrap items-center gap-2">{[...today.map((i, n) => [n, `문제 ${n + 1}${i.pick === undefined ? "" : i.correct ? " ⭕" : " ❌"}`] as const), ...(shop.practice ? [[3, "연습"] as const] : [])].map(([n, t]) => <button key={n} type="button" aria-pressed={n === idx} onClick={() => setAt(n)} className={`rounded-full border px-3 py-1.5 text-xs font-bold ${n === idx ? "border-ink bg-ink text-paper" : "border-line-strong bg-paper text-ink-soft"}`}>{t}</button>)}<span className="ml-auto text-xs text-mute">맞히면 발자국 {shop.reward}개, 오늘 {today.reduce((s, i) => s + (i.gained ?? 0), 0)}개</span></div>
    {it ? <>
      <p className="mt-4 text-xs font-bold text-mocha-deep">{it.topic}{it.slot === 0 ? ", 연습(발자국 없음)" : ""}</p>
      <p className="mt-1 text-lg font-bold">{it.ask}</p>
      <ul className="mt-2 grid gap-1 text-sm">{(it.data.tables ?? []).map(([t, c, ko]) => <li key={t} className="rounded-xl bg-cream px-3 py-2"><b className="font-mono">{t}</b> <span className="font-mono text-xs">({c})</span><span className="block text-xs text-ink-soft">{ko}</span></li>)}</ul>
      <p className="mt-3 rounded-2xl border border-line-strong bg-paper p-4 font-mono text-base leading-8 [overflow-wrap:anywhere]">{head}<b className={`mx-0.5 inline-block min-w-16 rounded-lg border-2 px-2 text-center leading-7 ${done ? "border-tendril bg-tendril/20" : "border-dashed border-mocha bg-mocha-tint"}`}>{done ? word : <span aria-label="빈칸">?</span>}</b>{tail}</p>
      <div role="group" aria-label="캡슐" className="mt-4 grid grid-cols-2 gap-2">{words.map((w, i) => { const right = done && i + 1 === it.lo, mine = done && i + 1 === it.pick; return <button key={w} type="button" disabled={busy || done} onClick={() => void answer(i + 1)} className={`flex min-h-12 items-center gap-2 rounded-full border-2 px-4 py-2 text-left font-mono text-sm font-bold ${right ? "border-tendril bg-tendril/20" : mine ? "border-mocha bg-mocha-tint" : "border-line-strong bg-cream enabled:hover:border-mocha"}`}><i aria-hidden="true" className="h-5 w-5 shrink-0 rounded-full border border-ink/40" style={{ background: `linear-gradient(${CAP[i]} 50%, #fffdf6 50%)` }} />{w}{right ? " ⭕" : mine ? " ❌" : ""}</button>; })}</div>
      {done && <div role="status" className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm"><p className="font-bold">{it.correct ? "⭕ 맞았어요!" : `❌ 아쉬워요. 정답: ${word}`}{it.gained ? ` 발자국 ${it.gained}개` : ""}</p><p className="mt-1 text-ink-soft">{it.why}</p></div>}
      {done && open >= 0 && <button type="button" className={`${BTN} mt-4 w-full`} onClick={() => setAt(open)}>다음 캡슐</button>}
      {open < 0 && (!shop.practice || shop.practice.pick !== undefined) && <button type="button" disabled={busy} className={`${BTN} mt-4 w-full`} onClick={() => void more()}>연습 문제 하나 더 (발자국 없음)</button>}
    </> : <p className="mt-4 text-sm text-mute">준비된 문제가 없어요.</p>}
    {bad && <p role="alert" className="mt-3 text-sm font-bold text-mocha-deep">{bad}</p>}
  </div>;
}
const CAP = ["#e8857a", "#f0b35a", "#7fb0d0", "#8ba475"];

const PETAL = ["#e8857a", "#f0b35a", "#8ba475", "#7f9fd0", "#b98bc4", "#e59ab5", "#d9795d"];
function Mural({ onLights }: { onLights: (l: Lights) => void }) {
  const [week, setWeek] = useState<Lights["week"] | null>(null), [bad, setBad] = useState(""), up = useRef(onLights);
  useEffect(() => { let on = true; askHall<{ lights: Lights }>({ do: "see" }).then((d) => { if (on) { setWeek(d.lights.week); up.current(d.lights); } }).catch((e: Error) => { if (on) setBad(e.message); }); return () => { on = false; }; }, []);
  const list = week ? flowers(week) : [], sum = list.reduce((a, d) => a + d.n, 0);
  return <div>
    <p className="text-sm text-ink-soft">골목 사람들이 하루에 맞힌 문제만큼 꽃이 자라요. 키가 큰 꽃일수록 많이 푼 날이에요.</p>
    {bad ? <p role="alert" className="mt-4 rounded-xl bg-mocha-tint px-4 py-3 text-sm">{bad}</p> : <ol className="mt-4 flex h-64 items-end justify-around gap-1 rounded-2xl border-8 border-[#8b8fae] bg-[#f6e8cc] px-2 pb-2">{list.map((d, i) => <li key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end text-center">
      <b className="text-sm">{d.n}</b>
      {d.n ? <svg viewBox="0 0 40 40" className="w-9 shrink-0" aria-hidden="true">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="20" cy="10" rx="7" ry="10" fill={PETAL[i % 7]} transform={`rotate(${a} 20 20)`} />)}<circle cx="20" cy="20" r="6" fill="#fff3c4" /></svg> : <span aria-hidden="true">🌱</span>}
      <i className="w-1.5 rounded-full bg-[#6f8a55]" style={{ height: `${d.tall * 1.25}px` }} aria-hidden="true" />
      <span className={`mt-1 text-sm ${i === list.length - 1 ? "font-bold" : ""}`}>{i === list.length - 1 ? "오늘" : WEEK[new Date(`${d.day}T00:00:00Z`).getUTCDay()]}</span></li>)}</ol>}
    {week && <p className="mt-3 text-sm">{sum ? `7일 동안 모두 ${sum.toLocaleString()}문제를 맞혔어요.` : "아직 꽃이 없어요. 오늘 첫 꽃을 피워 볼까요?"}</p>}
  </div>;
}

const NAME: Record<GolmokToy, string> = { clock: "🕰️ 골목 시계탑", gacha: "🔮 SQL 빈칸 뽑기", wall: "🌼 이번 주 벽화" };
export default function GolmokToys({ toy, onClose, onLights }: { toy: GolmokToy; onClose: () => void; onLights: (l: Lights) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const body: Record<GolmokToy, ReactNode> = { clock: <Clock />, gacha: <Blank />, wall: <Mural onLights={onLights} /> };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="toy-title"
      className="m-auto max-h-[88dvh] w-[min(520px,calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl [word-break:keep-all] backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-mocha-tint px-6 pb-4 pt-5"><div><p className="text-xs font-bold text-mocha-deep">골목 마을</p><h2 id="toy-title" className="mt-1 text-2xl font-bold">{NAME[toy]}</h2></div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button></div>
      <div className="px-6 py-5">{body[toy]}</div>
    </dialog>
  );
}
