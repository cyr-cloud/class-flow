"use client";

// 마을 퀴즈 대결 (GAME-34). 분야와 걸 발자국을 골라 신청하고, 단답형 한 문제를 먼저 맞히면 이긴다.

import { useCallback, useEffect, useRef, useState } from "react";
import { DUEL_STAKES, type DuelNotice, type DuelState } from "@/lib/duel/model";
import { useTouch } from "./touch";
import { QUIZ_TOPICS, type QuizTopic } from "@/lib/quiz/topics";
import { footprintsChanged } from "@/lib/footprints/changed";
import styles from "./Duel.module.css";

export async function duelPost<T>(body: Record<string, unknown>): Promise<T> {
  const r = await fetch("/api/space/duel", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  footprintsChanged();
  return data.duel as T;
}

export interface Fighter { pid: string; name: string; face?: string }
type Send = (m: { to: string; id: string; what: DuelNotice["what"]; draw?: boolean }) => Promise<{ ok: boolean; error?: string }>;

/** id가 없으면 분야 고르기부터, 있으면 그 대결을 보여 준다 */
export default function DuelDialog({ id: first, me, you, hideYours, notice, send, onClose }: {
  id: string | null; me: Fighter; hideYours: boolean; you: Fighter; notice: DuelNotice | null; send: Send; onClose: () => void;
}) {
  const touch = useTouch(), ref = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null);
  const [id, setId] = useState(first);
  const [category, setCategory] = useState<QuizTopic>("ai-basic");
  const [stake, setStake] = useState<number>(1);
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [until, setUntil] = useState(0);
  const [clock, setClock] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [text, setText] = useState("");
  const [miss, setMiss] = useState(0);
  const [quit, setQuit] = useState(false);
  const told = useRef(false);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const d = await duelPost<DuelState>({ do: "state", id });
      setDuel((old) => (old?.state === "done" ? old : d));
      if ("left" in d) setUntil(performance.now() + d.left);
    } catch { /* 곧 다시 읽는다 */ }
  }, [id]);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const state = duel?.state;
  // 기다리는 동안과 겨루는 동안 다시 읽는다. 알림이 오면 바로 읽는다
  useEffect(() => {
    if (!id || state === "done" || state === "closed") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 열자마자 지금 모습을 받아 온다
    void load();
    const t = setInterval(() => void load(), state === "ask" ? 1200 : 2000);
    return () => clearInterval(t);
  }, [id, state, load]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 상대의 알림을 받으면 다시 읽는다
    if (notice && notice.id === id) void load();
  }, [notice, id, load]);
  // 남은 시간. 다 되면 바로 다시 읽는다(문제가 열리거나 끝난다)
  useEffect(() => {
    if (state !== "open" && state !== "ready" && state !== "ask") return;
    let done = false;
    const t = setInterval(() => {
      const left = until - performance.now();
      setClock(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0 && !done) { done = true; void load(); }
    }, 100);
    return () => clearInterval(t);
  }, [state, until, load]);
  useEffect(() => { if (state === "ask") input.current?.focus(); }, [state]);
  // 무승부면 머리 위 VS를 내린다(이겼을 때는 답을 낼 때 알린다)
  const tie = duel?.state === "done" && duel.result === "draw", tell = useRef(send);
  useEffect(() => { tell.current = send; });
  useEffect(() => { if (tie && id) void tell.current({ to: you.pid, id, what: "end", draw: true }); }, [tie, id, you.pid]);

  async function ask() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const made = await duelPost<{ id: string }>({ do: "create", category, stake });
      const r = await send({ to: you.pid, id: made.id, what: "ask" });
      if (!r.ok) {
        void duelPost({ do: "close", id: made.id }).catch(() => {});
        setMessage(r.error ?? "신청하지 못했어요.");
      } else setId(made.id);
    } catch (e) { setMessage(e instanceof Error ? e.message : "신청하지 못했어요."); } finally { setBusy(false); }
  }
  async function answer(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy || !id) return;
    setBusy(true);
    try {
      const r = await duelPost<{ ok: boolean; over?: boolean; slow?: boolean }>({ do: "answer", id, text: t });
      if (r.ok || r.over) { await load(); if (r.ok) void send({ to: you.pid, id, what: "end" }); }
      else if (r.slow) setMessage("한 번에 하나씩! 잠깐만요.");
      else { setMiss((n) => n + 1); setText(""); setMessage(`「${t}」 아니에요. 다시!`); }
    } catch (x) { setMessage(x instanceof Error ? x.message : "다시 눌러 주세요."); } finally {
      setBusy(false);
      input.current?.focus();
    }
  }
  async function giveUp() {
    if (busy || !id) return;
    setBusy(true);
    try {
      await duelPost<boolean>({ do: "giveup", id });
      await load();
    } catch (x) { setMessage(x instanceof Error ? x.message : "다시 눌러 주세요."); } finally { setBusy(false); }
  }
  // 답이 나가면 입력 칸이 잠기지 않게 하되, 신청만 해 두고 닫으면 거둔다
  function closed() {
    if (id && state === "open" && !told.current) {
      told.current = true;
      void duelPost({ do: "close", id }).catch(() => {});
      void send({ to: you.pid, id, what: "no" });
    }
    onClose();
  }

  const face = (f: Fighter) => (
    <span className={styles.fighter}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <i>{f.face && <img src={f.face} alt="" draggable={false} />}</i><b>{f.name}</b>
    </span>
  );
  const playing = state === "ready" || state === "ask";
  return (
    <dialog ref={ref} className={styles.duel} aria-label="퀴즈 대결" onClose={closed} onCancel={(e) => { if (playing && !(duel?.state === "ask" && duel.quit)) e.preventDefault(); }} onPointerDown={(e) => e.stopPropagation()}>
      <div className={styles.head}>
        <h2>⚔️ 퀴즈 대결</h2>
        {(!playing || (duel?.state === "ask" && duel.quit)) && <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>}
      </div>
      <div className={styles.vs}>{face(me)}<em>VS</em>{face(you)}</div>

      {!id && <>
        <p className={styles.label}>퀴즈 분야</p>
        <div className={styles.picks} role="group" aria-label="퀴즈 분야">
          {(Object.keys(QUIZ_TOPICS) as QuizTopic[]).map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>{QUIZ_TOPICS[c]}</button>)}
        </div>
        <p className={styles.label}>걸 발자국</p>
        <div className={styles.picks} role="group" aria-label="걸 발자국">
          {DUEL_STAKES.map((n) => <button key={n} type="button" aria-pressed={stake === n} onClick={() => setStake(n)}>{n === 1 ? "기본" : `×${n}`} <b>🐾 {n}</b></button>)}
        </div>
        <p className={styles.hint}>먼저 정답을 쓴 사람이 상대의 발자국 {stake}을 가져가요. 레벨은 내려가지 않아요.</p>
        <button type="button" className={styles.go} disabled={busy} onClick={() => void ask()}>{busy ? "신청하는 중…" : "대결 신청"}</button>
      </>}

      {duel && id && <p className={styles.terms}>{QUIZ_TOPICS[duel.category]} · 발자국 {duel.stake}</p>}
      {id && (state === "open" || !state) && <>
        <p className={styles.big}>{you.name}님의 답을 기다려요… {clock > 0 && `${clock}초`}</p>
        <button type="button" className={styles.plain} onClick={() => ref.current?.close()}>신청 취소</button>
      </>}
      {state === "ready" && <p className={styles.count} aria-live="assertive">{Math.max(1, clock)}</p>}
      {duel?.state === "ask" && duel.quit && <>
        <div className={styles.bar}><i style={{ width: `${Math.min(100, (clock / 30) * 100)}%` }} /></div>
        <p className={styles.question}>{duel.question}</p>
        <p className={styles.big}>🏳️ 기권했어요. {you.name}님이 푸는 중… {clock}초</p>
        <p className={styles.hint}>{you.name}님이 맞히면 지고, 못 맞히거나 기권하면 무승부예요.</p>
      </>}
      {duel?.state === "ask" && !duel.quit && <form onSubmit={answer}>
        <div className={styles.bar}><i style={{ width: `${Math.min(100, (clock / 30) * 100)}%` }} /></div>
        {duel.youQuit && <p className={styles.quitNote} role="alert">🏳️ {you.name}님이 기권했어요! 맞히면 이기고, 나도 기권하면 무승부예요.</p>}
        <p className={styles.question}>{duel.question}</p>
        <div className={styles.line} key={miss} data-miss={miss > 0}>
          <input ref={input} value={text} maxLength={60} autoFocus autoComplete="off" spellCheck={false} aria-label="정답" placeholder={touch ? "정답을 써 주세요" : "정답을 쓰고 Enter"} onChange={(e) => setText(e.target.value)} />
          <button type="submit" disabled={!text.trim()}>정답!</button>
        </div>
        <p className={styles.hint} role="status">{message || `${clock}초 남았어요. 틀려도 다시 쓸 수 있어요.`}</p>
        {quit
          ? <div className={styles.quit}><span>기권하면 더 답할 수 없어요. {you.name}님이 맞히면 져요.</span><button type="button" disabled={busy} onClick={() => void giveUp()}>기권</button><button type="button" onClick={() => { setQuit(false); input.current?.focus(); }}>계속하기</button></div>
          : <button type="button" className={styles.giveup} onClick={() => setQuit(true)}>🏳️ 기권하기</button>}
      </form>}
      {duel?.state === "done" && <div className={styles.end} data-result={duel.result} role="status">
        <p className={styles.big}>{duel.gave === "both" ? "🏳️ 둘 다 기권했어요. 무승부!" : duel.result === "win" ? `🎉 이겼어요! 발자국 +${duel.moved}` : duel.result === "lose" ? `${you.name}님이 먼저 맞혔어요. 발자국 -${duel.moved}` : duel.gave === "me" ? `⏰ ${you.name}님도 못 맞혔어요. 무승부!` : duel.gave === "you" ? `⏰ ${you.name}님은 기권했고 나도 못 맞혔어요. 무승부!` : "⏰ 아무도 못 맞혔어요. 무승부!"}</p>
        <p className={styles.question}>{duel.question}</p>
        <p>정답 <b>{duel.answer}</b> {duel.why}</p>
        <div className={styles.tries}>
          {[{ who: "내가 쓴 답", list: duel.mine, won: duel.result === "win" }, { who: `${you.name}님이 쓴 답`, list: hideYours ? null : duel.yours, won: duel.result === "lose" }].map(({ who, list, won }) => (
            <div key={who}><b>{who}</b>
              {list === null ? <p>차단한 사람이라 보여 주지 않아요.</p> : list.length === 0 ? <p>하나도 안 썼어요.</p>
                : <ol>{list.map((x, i) => <li key={i} data-right={won && i === list.length - 1}>{x}</li>)}</ol>}
            </div>
          ))}
        </div>
        <p className={styles.hint}>🐾 내 발자국 {duel.balance}</p>
        <button type="button" className={styles.go} autoFocus onClick={() => ref.current?.close()}>닫기</button>
      </div>}
      {state === "closed" && <><p className={styles.big}>대결이 시작되지 않았어요.</p><p className={styles.hint}>{notice?.id === id && notice?.what === "poor" ? `${you.name}님의 발자국이 ${duel?.stake}보다 적어서 대결할 수 없어요.` : "상대가 거절했거나 시간이 지났어요."}</p><button type="button" className={styles.go} onClick={() => ref.current?.close()}>닫기</button></>}
      {message && (!id || state === "open") && <p className={styles.hint} role="alert">{message}</p>}
    </dialog>
  );
}

/** 받은 신청. 화면을 막지 않고 위에 뜬다 */
export function DuelInvite({ id, you, send, onAccept, onClose }: { id: string; you: Fighter; send: Send; onAccept: () => void; onClose: () => void }) {
  const [duel, setDuel] = useState<DuelState | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const close = useRef(onClose);
  const reply = useRef(send), from = you.pid;
  useEffect(() => { close.current = onClose; reply.current = send; });
  useEffect(() => {
    let alive = true, timer: ReturnType<typeof setTimeout>;
    duelPost<DuelState>({ do: "state", id }).then((d) => {
      if (!alive) return;
      if (d.state !== "open") { close.current(); return; }
      // 걸 발자국이 없으면 카드를 띄우지 않고 신청한 사람에게 바로 알린다
      if (d.balance < d.stake) {
        void duelPost({ do: "close", id }).catch(() => {});
        void reply.current({ to: from, id, what: "poor" });
        close.current();
        return;
      }
      setDuel(d);
      timer = setTimeout(() => close.current(), d.left);
    }).catch(() => close.current());
    return () => { alive = false; clearTimeout(timer); };
  }, [id, from]);
  if (!duel) return null;
  const yes = async () => {
    setBusy(true);
    try { await duelPost({ do: "accept", id }); void send({ to: you.pid, id, what: "yes" }); onAccept(); }
    catch (e) { setMessage(e instanceof Error ? e.message : "수락하지 못했어요."); setBusy(false); }
  };
  const no = () => { void duelPost({ do: "close", id }).catch(() => {}); void send({ to: you.pid, id, what: "no" }); onClose(); };
  return (
    <section className={styles.invite} role="alertdialog" aria-label="퀴즈 대결 신청" onPointerDown={(e) => e.stopPropagation()}>
      <span className={styles.fighter}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <i>{you.face && <img src={you.face} alt="" draggable={false} />}</i>
      </span>
      <div>
        <b>{you.name}님의 퀴즈 대결 신청</b>
        <p>{QUIZ_TOPICS[duel.category]} · 이기면 +{duel.stake}, 지면 -{duel.stake} 🐾 (내 발자국 {duel.balance})</p>
        {message && <p role="alert">{message}</p>}
        <div className={styles.answer}>
          <button type="button" disabled={busy} onClick={() => void yes()}>받아들이기</button>
          <button type="button" className={styles.plain} onClick={no}>거절</button>
        </div>
      </div>
    </section>
  );
}
