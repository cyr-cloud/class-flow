"use client";

// 드래곤 경마장 (GAME-202). 중세 왕국 경마장 앞에서 연다. 5분마다 한 판, 모두 같은 경주를 본다.
// 발자국을 걸고 맞히면 건 만큼 × 배당을 받는다. 거는 방법은 둘: 1등 맞히기 · 3등 안에 들기(자주 맞히고 배당은 낮다).
// 거는 개수·판수 한도 없음(2026-12-16 사용자 「한도는 안두는게 좋을거같음」).
// 판·배당·결과·잔액·정산은 DB 함수(dragon_race)가 정한다. 순서는 걸기가 마감된 뒤에만 내려온다.

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { ADULT_STAGE, petImage } from "@/lib/space/pets";
import { MIN_BET, RACERS, phaseOf, raceHit, raceProgress, type RaceKind, type RaceState } from "@/lib/space/race";
import { forgetRaceBet, markRaceSeen, rememberRaceBet, setRaceDialogOpen } from "@/lib/space/raceNotice";

async function post(body: object): Promise<RaceState> {
  const r = await fetch("/api/space/race", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok || !d?.race) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d.race as RaceState;
}
const clock = (sec: number) => `${Math.floor(Math.max(0, sec) / 60)}:${String(Math.max(0, sec) % 60).padStart(2, "0")}`;

export default function RaceDialog({ images, onBet, onClose }: { images: Record<string, string>; /** 걸었을 때(마을 알림이 이 판을 지켜보게) */ onBet?: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<RaceState | null>(null);
  const [got, setGot] = useState(0); // state를 받은 시각(ms)
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // 건 사람 이름을 보여 줄 드래곤(카드에 마우스를 올리거나 눌렀을 때)
  const [whoAt, setWhoAt] = useState<number | null>(null);
  const [pick, setPick] = useState(0);
  const [kind, setKind] = useState<RaceKind>("win");
  const [amount, setAmount] = useState("");
  const seen = useRef(-1);

  const apply = (s: RaceState) => { setState(s); setGot(Date.now()); setNow(Date.now()); };
  useEffect(() => {
    ref.current?.showModal();
    setRaceDialogOpen(true);
    let alive = true;
    const read = () => post({}).then((s) => { if (alive) { apply(s); setError(""); } }).catch((e: Error) => { if (alive) setError(e.message); });
    void read();
    const poll = setInterval(read, 4000);
    const tick = setInterval(() => setNow(Date.now()), 100);
    return () => { alive = false; clearInterval(poll); clearInterval(tick); setRaceDialogOpen(false); };
  }, []);

  // 화면 시계: 받은 뒤 흐른 시간을 더한다. 판이 넘어가면 다음 읽기가 새 판을 가져온다
  const at = state ? Math.min(state.period, state.at + (now - got) / 1000) : 0;
  const phase = state ? phaseOf(state, at) : "bet";
  const u = state ? (at - state.start) / (state.end - state.start) : 0;
  const winner = state?.finish?.[0] ?? 0;
  // 정산된 걸 알게 되면 상단 발자국도 다시 읽게 한다
  useEffect(() => {
    if (!state?.last || seen.current === state.last.race) return;
    if (seen.current !== -1) footprintsChanged();
    seen.current = state.last.race;
  }, [state?.last]);

  // 이 창에서 내 결과를 보았으면 가운데 결과 창은 다시 띄우지 않는다(GAME-221)
  const shownRace = phase === "result" && state?.mine && state.finish ? state.race : 0;
  useEffect(() => {
    if (shownRace && state?.mine) markRaceSeen({ race: shownRace, dragon: state.mine.dragon, amount: state.mine.amount, kind: state.mine.kind });
  }, [shownRace]); // eslint-disable-line react-hooks/exhaustive-deps

  // 고른 방법의 배당(3등 안 배당이 없는 옛 판은 1등 맞히기만)
  const useKind: RaceKind = kind === "place" && state?.place ? "place" : "win";
  const oddsOf = (k: RaceKind | undefined, no: number) => (k === "place" ? state?.place?.[no - 1] : state?.odds[no - 1]) ?? 0;
  const kindLabel = (k: RaceKind | undefined) => (k === "place" ? "3등 안에 들면" : "1등 하면");
  const mineHit = !!state?.mine && !!state.finish && raceHit(state.mine.kind, state.mine.dragon, state.finish);
  const stake = Number(amount);
  const okStake = Number.isInteger(stake) && stake >= MIN_BET && !!state && stake <= state.balance;
  const bet = async () => {
    if (!state || !pick || !okStake) return;
    const r = RACERS[pick - 1];
    if (!confirm(`${r.name}에게 발자국 ${stake.toLocaleString()}개를 걸까요?\n${kindLabel(useKind)} ${Math.floor(stake * oddsOf(useKind, pick)).toLocaleString()}개를 받고, 아니면 건 발자국을 잃어요.`)) return;
    setBusy(true); setError("");
    // 걸면 그 판이 끝나는 시각을 적어 둔다: 창을 닫고 어디에 있든 끝나면 가운데 결과 창이 뜬다(GAME-221)
    try { const s = await post({ do: "bet", dragon: pick, amount: stake, kind: useKind }); apply(s); rememberRaceBet(s.race, s.at, s.end); footprintsChanged(); setAmount(""); onBet?.(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  // 걸기 취소: 마감 전에만(2026-12-16 사용자 「경매도 취소 가능하게 해줘」). 건 발자국을 그대로 돌려받고 다시 걸 수 있다
  const cancel = async () => {
    if (!state?.mine || !confirm("이번 판에 건 것을 취소할까요? 건 발자국은 그대로 돌려받아요.")) return;
    setBusy(true); setError("");
    try { const s = await post({ do: "cancel" }); apply(s); forgetRaceBet(s.race); footprintsChanged(); onBet?.(); }
    catch (e) { setError((e as Error).message); }
    setBusy(false);
  };

  return (
    <dialog ref={ref} onClose={(e) => { if (e.target === ref.current) onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="race-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[92dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#f6ecd2] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중세 왕국 · 시장</p>
          <h2 id="race-title" className="mt-1 text-2xl font-bold">🐉 드래곤 경마장</h2>
          <p className="mt-1 text-sm text-ink-soft">5분마다 한 판! 1등을 맞히거나, 3등 안에 들 드래곤을 골라 발자국을 걸어요. 맞히면 건 만큼 × 배당을 받아요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="px-6 py-5">
        {error && <p role="alert" className="mb-3 text-sm text-mocha-deep">{error}</p>}
        {!state && !error && <p className="text-sm text-mute">경마장을 살피는 중…</p>}
        {state && <>
          <div className="flex flex-wrap items-center justify-between gap-2" aria-live="polite">
            <p className="text-sm font-bold">
              {phase === "bet" ? <>걸기 마감까지 <b className="tabular-nums text-mocha-deep">{clock(Math.ceil(state.close - at))}</b></>
                : phase === "closed" ? <>마감! 곧 출발해요 <b className="tabular-nums text-mocha-deep">{Math.ceil(state.start - at)}</b></>
                : phase === "run" ? "달리는 중! 🏁"
                : <>🏆 1등 <b className="text-mocha-deep">{RACERS[winner - 1]?.name}</b> · 다음 판까지 {Math.ceil(state.period - at)}초</>}
            </p>
            <p className="text-sm text-ink-soft">내 발자국 <b className="tabular-nums text-ink">{state.balance.toLocaleString()}</b></p>
          </div>

          {/* 트랙: 출발 전에는 출발선, 달릴 때는 DB가 정한 순서대로 들어온다 */}
          <ol className="mt-3 overflow-hidden rounded-2xl border border-line bg-[#e9dfc4]">
            {RACERS.map((r) => {
              const rank = state.finish ? state.finish.indexOf(r.no) : -1;
              const p = phase === "run" && rank >= 0 ? raceProgress(state.race, r.no, rank, u) : phase === "result" ? 1 : 0;
              // 달리는 동안에는 마을에서 쓰는 옆걸음 그림(오른쪽을 본다)으로 달린다(2026-12-16 사용자 「걸어가는 모션으로 하는게 달리는거같자나, 왜 통통 튐?」)
              const src = (phase === "run" && p < 1 ? petImage(images, "w", r.id, ADULT_STAGE) : undefined) ?? petImage(images, "stand", r.id, ADULT_STAGE);
              const chosen = state.mine?.dragon === r.no;
              return (
                <li key={r.no} className={`relative h-14 border-b border-line/70 last:border-b-0 ${chosen ? "bg-mocha-tint" : ""}`}>
                  <span className="absolute left-2 top-1/2 z-10 -translate-y-1/2 text-[11px] font-bold text-ink-soft">{r.no}</span>
                  <span aria-hidden="true" className="absolute bottom-0 right-10 top-0 w-1 bg-[repeating-linear-gradient(0deg,#262626_0_6px,#fff_6px_12px)]" />
                  <span className="absolute top-1/2 flex -translate-y-1/2 items-center gap-1 motion-safe:transition-[left] motion-safe:duration-100 motion-safe:ease-linear" style={{ left: `calc(24px + (100% - 110px) * ${p})` }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src ? <img src={src} alt="" draggable={false} className="h-12 w-12 object-contain" /> : <span className="text-2xl">🐉</span>}
                    {phase === "result" && rank === 0 && <span className="text-lg" aria-label="1등">🏆</span>}
                    {phase === "result" && rank > 0 && <span className="text-[11px] font-bold text-mute">{rank + 1}등</span>}
                  </span>
                </li>
              );
            })}
          </ol>

          {/* 내 걸기 결과 */}
          {phase === "result" && state.mine && (
            <p role="status" className={`mt-3 rounded-2xl px-4 py-3 text-sm font-bold ${mineHit ? "bg-tendril/20 text-ink" : "bg-gardenia text-ink-soft"}`}>
              {mineHit
                ? `🎉 맞혔어요! ${RACERS[state.mine.dragon - 1].name} ${(state.finish?.indexOf(state.mine.dragon) ?? 0) + 1}등 · 발자국 ${Math.floor(state.mine.amount * oddsOf(state.mine.kind, state.mine.dragon)).toLocaleString()}개를 받아요.`
                : `아쉬워요. ${RACERS[state.mine.dragon - 1].name}에게 건 발자국 ${state.mine.amount.toLocaleString()}개를 잃었어요.`}
            </p>
          )}

          {/* 거는 방법 고르기 */}
          {phase === "bet" && !state.mine && state.place && (
            <div role="radiogroup" aria-label="거는 방법" className="mt-4 grid grid-cols-2 gap-2">
              {([["win", "🏆 1등 맞히기", "배당이 커요"], ["place", "🥉 3등 안에 들기", "자주 맞혀요 · 배당은 낮아요"]] as const).map(([k, label, note]) => (
                <button key={k} type="button" role="radio" aria-checked={useKind === k} onClick={() => setKind(k)}
                  className={`rounded-2xl border px-3 py-2 text-left ${useKind === k ? "border-ink bg-ink text-white" : "border-line-strong bg-paper text-ink-soft"}`}>
                  <b className="block text-sm">{label}</b>
                  <span className="text-[11px] opacity-80">{note}</span>
                </button>
              ))}
            </div>
          )}

          {/* 드래곤 고르기 */}
          <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {RACERS.map((r) => {
              const mineHere = state.mine?.dragon === r.no;
              const src = petImage(images, "stand", r.id, ADULT_STAGE);
              const list = state.who?.[String(r.no)] ?? [];
              return (
                <li key={r.no} className="relative" onPointerEnter={() => setWhoAt(r.no)} onPointerLeave={() => setWhoAt((n) => (n === r.no ? null : n))} onClick={() => setWhoAt(r.no)}>
                  <button type="button" disabled={phase !== "bet" || !!state.mine || busy} aria-pressed={pick === r.no} onClick={() => setPick(r.no)}
                    className={`flex w-full flex-col items-center rounded-2xl border p-2 text-center ${mineHere || (pick === r.no && !state.mine) ? "border-mocha bg-mocha-tint" : "border-line"} disabled:opacity-80`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src ? <img src={src} alt="" className="h-14 w-14 object-contain" /> : <span className="text-3xl">🐉</span>}
                    <b className="text-sm">{r.no}. {r.name}</b>
                    <span className={`text-sm tabular-nums ${useKind === "win" || state.mine ? "font-black text-mocha-deep" : "text-mute"}`}>1등 {state.odds[r.no - 1].toFixed(1)}배</span>
                    {state.place && <span className={`text-xs tabular-nums ${useKind === "place" && !state.mine ? "font-black text-mocha-deep" : "text-mute"}`}>3등 안 {state.place[r.no - 1].toFixed(2)}배</span>}
                    <span className={`text-[11px] text-mute ${list.length ? "underline decoration-dotted underline-offset-2" : ""}`}>{state.bets[String(r.no)] ?? 0}명 걸었어요</span>
                    {state.wins && <span className="text-[11px] text-ink-soft">🏆 {state.wins[r.no - 1].toLocaleString()}승</span>}
                  </button>
                  {/* 누가 걸었는지는 카드에 마우스를 올리거나 누르면 보인다(2026-12-17 사용자 「걸때마다 줄이 늘어나니까 … 마우스를 올리면 누가 걸었는지」) */}
                  {whoAt === r.no && list.length > 0 && (
                    <div role="tooltip" className="pointer-events-none absolute left-1/2 top-full z-20 mt-1 w-max max-w-[220px] -translate-x-1/2 rounded-xl border border-line-strong bg-paper px-3 py-2 text-left text-xs text-ink-soft shadow-lg">
                      <b className="block text-ink">{r.name}에 건 사람</b>
                      {list.slice(0, 12).map((w, i) => <span key={i} className="block">{w.name}{w.kind === "place" ? " (3등 안)" : " (1등)"}</span>)}
                      {list.length > 12 && <span className="block">외 {list.length - 12}명</span>}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {state.mine ? (
            <p className="mt-4 rounded-2xl bg-cream px-4 py-3 text-sm">이번 판: <b>{RACERS[state.mine.dragon - 1].name}</b>에게 발자국 <b className="tabular-nums">{state.mine.amount.toLocaleString()}</b>개를 걸었어요({state.mine.kind === "place" ? "3등 안에 들기" : "1등 맞히기"}). {kindLabel(state.mine.kind)} <b className="tabular-nums">{Math.floor(state.mine.amount * oddsOf(state.mine.kind, state.mine.dragon)).toLocaleString()}</b>개!
              {phase === "bet" && !state.mine.paid && <button type="button" disabled={busy} onClick={() => void cancel()} className="ml-2 rounded-full border border-line-strong bg-paper px-3 py-1 text-xs font-bold text-ink-soft">걸기 취소</button>}</p>
          ) : phase === "bet" ? (
            <form className="mt-4 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); void bet(); }}>
              <label className="text-sm font-bold" htmlFor="race-amount">걸 발자국</label>
              <input id="race-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, "").slice(0, 9))} placeholder={`${MIN_BET}개부터`}
                className="w-32 rounded-full border border-line-strong px-4 py-2 text-sm tabular-nums" />
              {[50, 200, 1000].map((n) => <button key={n} type="button" onClick={() => setAmount(String(Math.min(state.balance, (Number(amount) || 0) + n)))} className="rounded-full border border-line px-3 py-2 text-xs font-bold">+{n}</button>)}
              <button type="button" onClick={() => setAmount(String(state.balance))} className="rounded-full border border-line px-3 py-2 text-xs font-bold">전부</button>
              <button type="submit" disabled={busy || !pick || !okStake} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white disabled:bg-gardenia disabled:text-mute">
                {!pick ? "드래곤을 골라 주세요" : state.balance < MIN_BET ? "발자국이 모자라요" : !okStake ? `${MIN_BET}개부터, 가진 만큼까지` : `${RACERS[pick - 1].name}에게 걸기`}
              </button>
            </form>
          ) : <p className="mt-4 text-sm text-mute">이번 판은 마감됐어요. 다음 판에 걸 수 있어요.</p>}

          {state.last && state.last.race !== state.race && (
            <p className="mt-3 text-xs text-ink-soft">지난 내 판: 1등 {RACERS[state.last.winner - 1]?.name} · {state.last.won ? `발자국 ${state.last.won.toLocaleString()}개를 받았어요` : `발자국 ${state.last.amount.toLocaleString()}개를 잃었어요`}</p>
          )}
          <p className="mt-4 text-[11px] leading-relaxed text-mute">배당은 판마다 달라져요. 배당이 높을수록 맞힐 가능성은 낮아요. 한 판에 한 번만 걸 수 있어요. 발자국은 마을에서만 쓰는 점수라 현금 가치가 없고, 사거나 팔거나 바꿀 수 없어요. 경마장에서 얻은 발자국은 레벨과 순위에 들어가지 않아요.</p>
        </>}
      </div>
    </dialog>
  );
}
