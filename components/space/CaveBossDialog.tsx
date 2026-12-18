"use client";

import { useEffect, useRef, useState } from "react";
import { footprintsChanged } from "@/lib/footprints/changed";
import { caveRequest, type CaveState } from "@/lib/space/caveBoss";
import styles from "./CaveBossDialog.module.css";

const DAY_LIMIT = 3;
const HEARTS = 5;

function serverClockOffset(state: CaveState) { return state.match ? Date.parse(state.match.serverTime) - Date.now() : 0; }

function Health({ label, value }: { label: string; value: number }) {
  return <div className={styles.health} role="meter" aria-label={`${label} 하트`}
    aria-valuemin={0} aria-valuemax={HEARTS} aria-valuenow={value}>
    <b>{label}</b>
    <span aria-hidden="true">{Array.from({ length: HEARTS }, (_, i) =>
      <i key={i} data-full={i < value}>♥</i>)}</span>
  </div>;
}

export default function CaveBossDialog({ initial, visit, onClose, onCallTeam }: {
  initial: CaveState;
  visit: string;
  onClose: () => void;
  /** 접속 중인 팀원 모두를 동굴 입구로 부르기(GAME-228). 결과 안내 문장을 돌려준다 */
  onCallTeam?: () => Promise<string>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [called, setCalled] = useState("");
  const [clock, setClock] = useState(() => Date.now());
  const [clockOffset, setClockOffset] = useState(() => serverClockOffset(initial));
  const requestId = useRef(0);
  const alive = useRef(true);
  const polling = useRef(false);
  const actionPending = useRef(false);

  useEffect(() => {
    alive.current = true;
    if (!dialog.current?.open) dialog.current?.showModal();
    const tick = window.setInterval(() => setClock(Date.now()), 125);
    const poll = async () => {
      if (polling.current || actionPending.current) return;
      polling.current = true;
      const id = ++requestId.current;
      try {
        const next = await caveRequest({ action: "state", visit });
        if (!alive.current || id !== requestId.current) return;
        if (next.match) setClockOffset(serverClockOffset(next));
        setState(next);
      } catch (failure) {
        if (alive.current && id === requestId.current) {
          setError(failure instanceof Error ? failure.message : "동굴에 연결하지 못했어요.");
        }
      } finally {
        polling.current = false;
      }
    };
    const interval = window.setInterval(() => void poll(), 700);
    return () => {
      alive.current = false;
      window.clearInterval(tick);
      window.clearInterval(interval);
    };
  }, [visit]);

  async function submit(choice?: string) {
    if (actionPending.current) return;
    const match = state.match;
    if (choice && !match) return;
    actionPending.current = true;
    const id = ++requestId.current;
    setBusy(true);
    setError("");
    try {
      const next = await caveRequest(choice && match
        ? { action: "answer", visit, match: match.id, round: match.round, choice }
        : { action: "start", visit, match: match?.id ?? null });
      if (!alive.current || id !== requestId.current) return;
      if (next.match) setClockOffset(serverClockOffset(next));
      setState(next);
    } catch (failure) {
      if (alive.current) setError(failure instanceof Error ? failure.message : "동굴에 연결하지 못했어요.");
    } finally {
      actionPending.current = false;
      if (alive.current) setBusy(false);
    }
  }

  const match = state.match;
  // 처치 보상을 받으면 위쪽 발자국 칸도 새로 읽는다(GAME-184)
  const rewarded = match?.phase === "won" ? match.reward ?? 0 : 0;
  useEffect(() => { if (rewarded > 0) footprintsChanged(); }, [rewarded]);
  const active = match?.phase === "question" || match?.phase === "review";
  const seconds = match ? Math.min(10, Math.max(0, Math.ceil((Date.parse(match.deadline) - clock - clockOffset) / 1000))) : 0;
  const pose = match?.phase === "won" ? "down"
    : match?.phase === "lost" || match?.phase === "review" && !match.hitBoss ? "attack"
      : match?.phase === "review" ? "hit" : "idle";

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="cave-boss-title"
    onClose={() => { void caveRequest({ action: "leave", visit }).catch(() => {}); onClose(); }}
    onKeyDown={(event) => event.stopPropagation()} onPointerDown={(event) => event.stopPropagation()}>
    <header className={styles.header}>
      <div><h2 id="cave-boss-title">바위 괴물의 동굴</h2><p>{state.team} · 오늘 도전 {state.attemptsLeft}/{DAY_LIMIT}판 남음</p></div>
      <button type="button" className={styles.close} onClick={() => dialog.current?.close()} aria-label="동굴 나가기">✕</button>
    </header>
    <div className={styles.arena}>
      <div className={styles.score}>
        <Health label="우리 팀" value={match?.teamHp ?? HEARTS} />
        <Health label="바위 괴물" value={match?.bossHp ?? HEARTS} />
      </div>
      <div key={`${match?.id}-${match?.round}-${pose}`} data-pose={pose} className={styles.boss} role="img" aria-label="바위 괴물" />
    </div>
    <section className={styles.controls}>
      {match?.phase === "question" ? <>
        <div className={styles.round}><b>라운드 {match.round}</b><span role="timer" aria-label="남은 시간">{seconds}초</span></div>
        {match.prompt ? <>
          <p className={styles.prompt}>{match.prompt}</p>
          <ul className={styles.choices} aria-label="보기 단어">
            {match.choices.map((choice) => <li key={choice}>{choice}</li>)}
          </ul>
          {match.choice ? <p className={styles.hint}>제출한 답 · {match.choice} · 팀의 결과를 기다리고 있어요.</p>
            : <CaveAnswerForm key={`${match.id}-${match.round}`} disabled={busy || seconds === 0} onSubmit={submit} />}
          {!match.choice && seconds === 0 && <p className={styles.hint}>팀의 결과를 기다리고 있어요.</p>}
          {match.answers && match.answers.length > 0 && <ul className={styles.party} aria-label="팀원이 답을 냈는지">
            {match.answers.map((a, i) => <li key={i} data-done={a.done || undefined} data-away={(!a.done && a.here === false) || undefined}>{a.done ? "✅" : a.here === false ? "💤" : "⏳"} {a.name}{a.me ? " (나)" : ""}{!a.done && a.here === false ? " · 나감" : ""}</li>)}
          </ul>}
        </> : <p>이미 시작한 판을 보고 있어요. 다음 도전부터 함께할 수 있어요.</p>}
      </> : match?.phase === "review" ? <>
        <p className={styles.prompt} role="status">{match.hitBoss ? "바위 괴물의 하트가 한 칸 줄었어요." : "우리 팀의 하트가 한 칸 줄었어요."}</p>
        <Review match={match} />
        <p className={styles.hint}>다음 라운드까지 {seconds}초</p>
      </> : <>
        {match && <div role="status">
          <p className={styles.prompt}>{match.phase === "won" ? "동굴 보스 처치!" : "우리 팀의 하트가 다 떨어졌어요."}</p>
          {match.phase === "won" && <p>{(match.reward ?? 0) > 0 ? `🐾 발자국 ${match.reward}을 받았어요.` : "오늘 발자국을 다 모았거나 이 판에 답을 내지 않아서 발자국은 받지 못했어요."}</p>}
          {match.weeklyClear && <p>이번 주 첫 동굴 클리어를 기록했어요.</p>}
          <Review match={match} />
        </div>}
        <p className={styles.hint}>함께 입장한 팀원 {state.present.length}명{state.present.length > 0 && ` · ${state.present.join(", ")}`}</p>
        <button className={styles.primary} type="button" disabled={busy || state.present.length < 2 || state.attemptsLeft === 0}
          onClick={() => void submit()}>{match ? "다시 도전" : "보스전 시작"}</button>
        {onCallTeam && state.attemptsLeft > 0 && <button className={styles.secondary} type="button" disabled={busy}
          onClick={() => void onCallTeam().then(setCalled)}>📣 접속 중인 팀원 모두 부르기</button>}
        {called && <p className={styles.hint} role="status">{called}</p>}
        {state.attemptsLeft === 0 ? <p className={styles.hint}>다음 도전은 한국 시간 자정에 열려요.</p>
          : state.present.length < 2 && <p className={styles.hint}>같은 팀원이 한 명 더 입장하면 시작할 수 있어요.</p>}
      </>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {active && <p className={styles.hint}>답을 낸 팀원 중 절반을 넘게 맞히면 보스에게 피해를 줘요. 지금 동굴에 있는 팀원이 모두 내면 바로 결과가 나와요.</p>}
    </section>
  </dialog>;
}

function CaveAnswerForm({ disabled, onSubmit }: { disabled: boolean; onSubmit: (answer: string) => Promise<void> }) {
  const [draft, setDraft] = useState("");
  const composing = useRef(false);
  return <form className={styles.answerForm} onSubmit={(event) => {
    event.preventDefault();
    const answer = draft.trim();
    if (!disabled && !composing.current && answer) void onSubmit(answer);
  }}>
    <input aria-label="정답 입력" placeholder="정답 단어를 직접 입력하세요" value={draft} disabled={disabled}
      autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={120}
      onChange={(event) => setDraft(event.target.value)}
      onPaste={(event) => event.preventDefault()} onDrop={(event) => event.preventDefault()}
      onCompositionStart={() => { composing.current = true; }}
      onCompositionEnd={() => { composing.current = false; }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.nativeEvent.isComposing || event.keyCode === 229)) event.preventDefault();
      }} />
    <button className={styles.primary} type="submit" disabled={disabled || !draft.trim()}>제출</button>
  </form>;
}

function Review({ match }: { match: NonNullable<CaveState["match"]> }) {
  return match.answer && <div className={styles.review}>
    <p>{match.prompt}</p>
    <b>정답 · {match.answer}</b>
    {match.explanation && <p>{match.explanation}</p>}
    {match.answers && match.answers.length > 0 && <ul className={styles.party} aria-label="팀원별 결과">
      {match.answers.map((a, i) => <li key={i} data-ok={a.ok || undefined} data-miss={!a.ok || undefined}>{a.ok ? "⭕" : "❌"} {a.name}{a.me ? " (나)" : ""}{a.choice ? ` · ${a.choice}` : " · 내지 않음"}</li>)}
    </ul>}
  </div>;
}
