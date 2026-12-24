"use client";

// 팀 퀴즈 대결 (GAME-206, 2026-12-17). 다른 팀을 골라 발자국을 걸고 신청 → 상대 팀 누구나 수락 → 40초 동안 팀원이 「참가」 → 단답형 5문제.
// 타격 대결(2026-12-17 사용자 「팀 타격 대결도 만들어줘」): 같은 흐름으로 모은 뒤 15초 동안 6번 치기로 상대 팀 참가자를 때린 수의 팀 합계로 겨룬다. 겨루는 동안은 창 대신 작은 점수판만 띄운다.
// 문제마다 먼저 맞힌 팀이 1점, 3점을 먼저 따거나 5문제가 끝나면 점수가 높은 팀이 이긴다. 채점·정산은 DB가 한다(lib/space/teamDuel.ts).

import BigCall from "./BigCall";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { QUIZ_TOPICS, type QuizTopic } from "@/lib/quiz/topics";
import { footprintsChanged } from "@/lib/footprints/changed";
import { TEAM_DUEL_SECONDS, TEAM_DUEL_STAKES, TEAM_DUEL_WIN, TEAM_STRIKE_SECONDS, teamDuelRequest, teamDuelSides, type TeamDuel, type TeamDuelDo, type TeamDuelState, type TeamStrikeLive } from "@/lib/space/teamDuel";
import { useTouch } from "./touch";
import styles from "./Duel.module.css";

const WHY: Record<string, string> = {
  expired: "상대 팀이 60초 안에 받지 않았어요.",
  declined: "상대 팀이 거절했어요.",
  cancelled: "신청을 거뒀어요.",
  few: "두 팀 모두 한 명 이상 참가해야 시작해요.",
};

/** strike: 마을 서버가 세는 점수와 끝난 뒤 결과. onTicket: 받은 시작표를 마을 서버에 가져간다 */
export default function TeamDuelDialog({ rival, strike, onTicket, onClose }: { /** 프로필에서 고른 상대 팀 표시(처음부터 골라 둔다) */ rival?: string; strike: TeamStrikeLive | null; onTicket: (ticket: string) => void; onClose: () => void }) {
  const touch = useTouch(), ref = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<TeamDuelState | null>(null);
  const [until, setUntil] = useState(0);
  const [clock, setClock] = useState(0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [text, setText] = useState("");
  const [miss, setMiss] = useState(0);
  const [target, setTarget] = useState(rival ?? "");
  const [category, setCategory] = useState<QuizTopic>("ai-basic");
  const [stake, setStake] = useState<number>(1);
  const [mode, setMode] = useState<"quiz" | "strike">("quiz");
  const sentTicket = useRef("");
  const ticketOut = useRef(onTicket);
  useEffect(() => { ticketOut.current = onTicket; });
  // 끝난 판을 닫고 새 대결 고르기로 넘어간 판
  const [dismissed, setDismissed] = useState("");
  const sending = useRef(false);
  const settled = useRef("");

  const take = useCallback((next: TeamDuelState) => {
    setState(next);
    if (next.duel) setUntil(performance.now() + next.duel.left);
    // 타격 대결 시작표는 판마다 한 번 마을 서버에 가져간다
    if (next.ticket && next.duel && sentTicket.current !== next.duel.id) { sentTicket.current = next.duel.id; ticketOut.current(next.ticket); }
    // 끝난 판을 처음 보면 상단 발자국을 다시 읽는다
    if (next.duel?.phase === "done" && settled.current !== next.duel.id) { settled.current = next.duel.id; footprintsChanged(); }
  }, []);
  const load = useCallback(async () => {
    if (sending.current) return;
    try { take(await teamDuelRequest({ do: "state" })); } catch { /* 곧 다시 읽는다 */ }
  }, [take]);
  const send = useCallback(async (body: TeamDuelDo) => {
    if (sending.current) return null;
    sending.current = true;
    setBusy(true);
    setMessage("");
    try {
      const next = await teamDuelRequest(body);
      take(next);
      return next;
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "처리하지 못했어요.");
      return null;
    } finally { sending.current = false; setBusy(false); }
  }, [take]);

  const duel = state?.duel && state.duel.id !== dismissed ? state.duel : null;
  const phase = duel?.phase;
  const isStrike = duel?.mode === "strike";
  const live = phase === "invite" || phase === "gather" || phase === "ready" || phase === "quiz" || phase === "reveal" || phase === "strike" || phase === "counting";
  // 타격 대결을 겨루는 동안은 창(모달)을 닫고 작은 점수판만 띄운다 → 마을에서 움직이고 6번으로 칠 수 있다
  const hud = isStrike && (phase === "ready" || phase === "strike" || phase === "counting");
  useEffect(() => { if (!hud && !ref.current?.open) ref.current?.showModal(); }, [hud]);
  // 마을 서버가 결과를 주면 바로 다시 읽는다(정산을 앞당긴다)
  const strikeToken = strike?.token;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 결과가 왔을 때 한 번 다시 읽는다
  useEffect(() => { if (strikeToken) void load(); }, [strikeToken, load]);
  // 겨루는 동안은 자주, 아닐 때는 천천히(걸려 온 신청을 알아챈다) 다시 읽는다
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 열자마자 지금 모습을 받아 온다
    void load();
    const t = setInterval(() => { if (document.visibilityState === "visible") void load(); }, live ? 1200 : 5000);
    return () => clearInterval(t);
  }, [load, live]);
  // 남은 시간. 다 되면 바로 다시 읽는다
  useEffect(() => {
    if (!live) return;
    let done = false;
    const t = setInterval(() => {
      const left = until - performance.now();
      setClock(Math.max(0, Math.ceil(left / 1000)));
      if (left <= 0 && !done) { done = true; void load(); }
    }, 100);
    return () => clearInterval(t);
  }, [live, until, load]);
  // 새 문제가 나오면 답 칸을 비운다
  const no = duel?.no ?? 0;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 문제가 바뀔 때만 비운다
  useEffect(() => { setText(""); setMiss(0); setMessage(""); }, [no]);

  const teams = state?.teams ?? [];
  const picked = teams.find((t) => t.tag === target && !t.busy) ?? null;
  async function answer(e: FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    const next = await send({ do: "answer", text: value });
    if (next?.wrong) { setMiss((n) => n + 1); setText(""); setMessage("땡! 다시 써 보세요."); }
    else if (next?.slow) setMessage("조금 천천히 써 주세요.");
  }

  const sides = duel ? teamDuelSides(duel) : null;
  const last = duel?.rounds.at(-1);
  const names = (list: string[]) => (list.length ? list.join(" · ") : "아직 없어요");
  const score = duel && sides && (
    <div className={styles.hudScore} aria-label="점수">
      <span>{sides.ours.name ?? "우리 팀"} <strong>{sides.ours.score}</strong></span><em>:</em><span><strong>{sides.theirs.score}</strong> {sides.theirs.name ?? "상대 팀"}</span>
    </div>
  );

  if (hud && duel && sides) {
    // 겨루는 동안은 마을 서버가 세는 점수를, 그 전에는 0을 보여 준다
    const hits = strike?.id === duel.id ? strike.hits : [0, 0];
    const mine = hits[duel.side - 1], yours = hits[2 - duel.side];
    return (
      <section className={styles.hud} role="status" aria-live="polite" onPointerDown={(e) => e.stopPropagation()}>
        <b className={styles.hudTitle}>🥊 팀 타격 대결 · 한 사람 발자국 {duel.stake}</b>
        <div className={styles.hudScore}><span>{sides.ours.name} <strong>{mine}</strong></span><em>:</em><span><strong>{yours}</strong> {sides.theirs.name}</span></div>
        {phase === "ready" ? <><p className={styles.hudBig}>{Math.max(1, clock)}</p><p className={styles.hudNote}>{duel.joined ? "상대 팀 가까이로 가세요! 곧 시작해요." : "참가하지 않아서 구경만 해요."}</p></>
          : phase === "strike" ? <><div className={styles.bar}><i style={{ width: `${Math.min(100, (clock / TEAM_STRIKE_SECONDS) * 100)}%` }} /></div><p className={styles.hudNote}>{clock}초 · {duel.joined ? <>상대 팀 참가자 가까이 가서 <kbd>6</kbd>으로 치세요!</> : "구경 중"}</p></>
          : <p className={styles.hudNote}>결과를 정리하는 중…</p>}
      </section>
    );
  }

  return (
    <dialog ref={ref} className={styles.duel} aria-labelledby="team-duel-title" onClose={onClose} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <div className={styles.head}>
        <h2 id="team-duel-title">⚔️ 팀 대결</h2>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>
      {!state && <p className={styles.hint} role="status">불러오는 중이에요…</p>}
      {state && !state.team && <p className={styles.big}>팀에 들어가면 팀 대결을 할 수 있어요.</p>}

      {state?.team && !duel && <>
        <div className={styles.picks} role="group" aria-label="대결 방식">
          <button type="button" aria-pressed={mode === "quiz"} onClick={() => setMode("quiz")}>🧠 퀴즈</button>
          <button type="button" aria-pressed={mode === "strike"} onClick={() => setMode("strike")}>🥊 타격</button>
        </div>
        <p className={styles.hint}>{mode === "quiz"
          ? `단답형 5문제를 문제마다 먼저 맞힌 팀이 1점, ${TEAM_DUEL_WIN}점을 먼저 따면 이겨요.`
          : `${TEAM_STRIKE_SECONDS}초 동안 6번(🥊)으로 상대 팀 참가자를 더 많이 때린 팀이 이겨요. 같은 곳에 모여 있어야 칠 수 있어요.`} 참가한 사람이 각자 발자국을 걸고, 진 팀이 건 발자국을 이긴 팀 참가자가 똑같이 나눠 가져요.</p>
        <p className={styles.label}>상대 팀</p>
        {teams.length === 0 ? <p className={styles.hint}>아직 다른 팀이 없어요. 다른 팀이 생기면 그 팀 사람의 캐릭터를 눌러 대결을 걸 수 있어요.</p> : (
          <div className={styles.picks} role="group" aria-label="상대 팀">
            {teams.map((t) => <button key={t.tag} type="button" disabled={t.busy} aria-pressed={picked?.tag === t.tag} onClick={() => setTarget(t.tag)}>{t.name} <b>{t.members}명</b>{t.busy && " · 대결 중"}</button>)}
          </div>
        )}
        {mode === "quiz" && <>
          <p className={styles.label}>분야</p>
          <div className={styles.picks} role="group" aria-label="분야">
            {(Object.keys(QUIZ_TOPICS) as QuizTopic[]).map((c) => <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}>{QUIZ_TOPICS[c]}</button>)}
          </div>
        </>}
        <p className={styles.label}>한 사람이 걸 발자국</p>
        <div className={styles.picks} role="group" aria-label="한 사람이 걸 발자국">
          {TEAM_DUEL_STAKES.map((n) => <button key={n} type="button" aria-pressed={stake === n} onClick={() => setStake(n)}><b>🐾 {n}</b></button>)}
        </div>
        <p className={styles.hint}>🐾 내 발자국 {state.balance ?? 0} · 하루 판수 제한은 없어요. 레벨은 내려가지 않아요.</p>
        <button type="button" className={styles.go} disabled={busy || !picked} onClick={() => picked && void send({ do: "ask", team: picked.tag, category, stake, mode })}>{busy ? "신청하는 중…" : picked ? `${picked.name}에 ${mode === "quiz" ? "퀴즈" : "타격"} 대결 신청` : "상대 팀을 골라 주세요"}</button>
      </>}

      {duel && sides && <p className={styles.terms}>{duel.category === "strike" ? `🥊 타격 ${TEAM_STRIKE_SECONDS}초` : QUIZ_TOPICS[duel.category]} · 한 사람 발자국 {duel.stake}</p>}
      {duel && sides && phase === "invite" && (duel.side === 1 ? <>
        <p className={styles.big}>{sides.theirs.name}의 답을 기다려요… {clock > 0 && `${clock}초`}</p>
        <p className={styles.hint}>우리 팀 참가: {names(sides.ours.players)}</p>
        <div className={styles.answer}>
          {!duel.joined && <button type="button" disabled={busy} onClick={() => void send({ do: "join" })}>나도 참가 (🐾 {duel.stake})</button>}
          <button type="button" className={styles.plain} disabled={busy} onClick={() => void send({ do: "cancel" })}>신청 취소</button>
        </div>
      </> : <>
        <p className={styles.big}>{sides.theirs.name}이(가) {isStrike ? "타격" : "퀴즈"} 대결을 걸어 왔어요! {clock > 0 && `${clock}초`}</p>
        <p className={styles.hint}>받으면 40초 동안 팀원이 참가를 누르고 바로 시작해요. 받는 사람은 발자국 {duel.stake}개를 걸어요(내 발자국 {state?.balance ?? 0}).</p>
        <div className={styles.answer}>
          <button type="button" disabled={busy} onClick={() => void send({ do: "accept" })}>받아들이기</button>
          <button type="button" className={styles.plain} disabled={busy} onClick={() => void send({ do: "decline" })}>거절</button>
        </div>
      </>)}

      {duel && sides && phase === "gather" && <>
        <p className={styles.big}>참가할 사람은 지금 눌러 주세요! {clock}초</p>
        <div className={styles.tries}>
          <div><b>{sides.ours.name} · {sides.ours.players.length}명</b><p>{names(sides.ours.players)}</p></div>
          <div><b>{sides.theirs.name} · {sides.theirs.players.length}명</b><p>{names(sides.theirs.players)}</p></div>
        </div>
        {duel.joined
          ? <><p className={styles.hint} role="status">참가했어요. 지면 발자국 {duel.stake}개를 잃고, 이기면 상대가 건 발자국을 나눠 받아요.</p><button type="button" className={styles.giveup} disabled={busy} onClick={() => void send({ do: "leave" })}>참가 취소</button></>
          : <button type="button" className={styles.go} disabled={busy} onClick={() => void send({ do: "join" })}>참가하기 (🐾 {duel.stake} 걸기)</button>}
      </>}

      {duel && !isStrike && phase === "ready" && <>{score}<p className={styles.count} aria-live="assertive">{Math.max(1, clock)}</p><p className={styles.hint}>곧 1번 문제가 나와요.</p></>}

      {duel && phase === "quiz" && <form onSubmit={answer}>
        {score}
        <div className={styles.bar}><i style={{ width: `${Math.min(100, (clock / TEAM_DUEL_SECONDS) * 100)}%` }} /></div>
        <p className={styles.label}>{duel.no}번 문제 · 5문제 중</p>
        <p className={styles.question}>{duel.question}</p>
        {duel.joined ? <>
          <div className={styles.line} key={`${duel.no}-${miss}`} data-miss={miss > 0}>
            <input value={text} maxLength={60} autoFocus autoComplete="off" spellCheck={false} aria-label="정답" placeholder={touch ? "정답을 써 주세요" : "정답을 쓰고 Enter"} onChange={(e) => setText(e.target.value)} />
            <button type="submit" disabled={!text.trim()}>정답!</button>
          </div>
          <p className={styles.hint} role="status">{message || `${clock}초 남았어요. 틀려도 다시 쓸 수 있어요. 팀에서 한 명만 맞히면 돼요.`}</p>
        </> : <p className={styles.hint}>참가하지 않아서 구경만 할 수 있어요. {clock}초</p>}
      </form>}

      {duel && phase === "reveal" && <div className={styles.end} role="status">
        {score}
        <p className={styles.big}>{!last || last.side === 0 ? "⏰ 아무도 못 맞혔어요" : last.side === duel.side ? `🎉 ${last.by ?? "우리 팀"}님이 맞혔어요!` : `${last.by ?? "상대 팀"}님(상대 팀)이 먼저 맞혔어요`}</p>
        {last && <><p className={styles.question}>{last.question}</p><p>정답 <b>{last.answer}</b> {last.why}</p></>}
        <p className={styles.hint}>{duel.no < 5 ? `곧 ${duel.no + 1}번 문제가 나와요…` : "결과를 정리하고 있어요…"}</p>
      </div>}

      {duel && sides && phase === "done" && <div className={styles.end} data-result={duel.result} role="status">
        {score}
        <p className={styles.big}>{duel.result === "win" ? `🎉 우리 팀이 이겼어요!${duel.moved ? ` 발자국 +${duel.moved}` : ""}` : duel.result === "lose" ? `${sides.theirs.name}이(가) 이겼어요.${duel.moved ? ` 발자국 ${duel.moved}` : ""}` : "🤝 무승부! 발자국은 그대로예요."}</p>
        {!duel.joined && <p className={styles.hint}>참가하지 않아서 내 발자국은 그대로예요.</p>}
        {isStrike && <p className={styles.hint}>때린 수 · 우리 팀 {sides.ours.score} : {sides.theirs.score} 상대 팀</p>}
        <ol className="mt-3 grid gap-1.5 text-left text-sm">
          {duel.rounds.map((r) => <li key={r.no} className="rounded-xl bg-gardenia px-3 py-2">
            <b>{r.no}. {r.question}</b>
            <span className="block">정답 <b>{r.answer}</b> · {r.side === 0 ? "아무도 못 맞힘" : `${r.side === duel.side ? "우리 팀" : "상대 팀"} ${r.by ?? ""}`}</span>
          </li>)}
        </ol>
        <p className={styles.hint}>🐾 내 발자국 {state?.balance ?? 0}</p>
        <div className={styles.answer} style={{ justifyContent: "center" }}>
          <button type="button" autoFocus onClick={() => ref.current?.close()}>닫기</button>
          <button type="button" className={styles.plain} onClick={() => { setDismissed(duel.id); setMessage(""); }}>새 대결 걸기</button>
        </div>
      </div>}

      {duel && phase === "closed" && <>
        <p className={styles.big}>대결이 시작되지 않았어요.</p>
        <p className={styles.hint}>{WHY[duel.why ?? ""] ?? "시간이 지났어요."}</p>
        <button type="button" className={styles.go} onClick={() => { setDismissed(duel.id); setMessage(""); }}>확인</button>
      </>}
      {message && phase !== "quiz" && <p className={styles.hint} role="alert">{message}</p>}
    </dialog>
  );
}

/** 우리 팀에 걸린 대결 알림. 창이 닫혀 있을 때 화면 위에 띄운다(팀을 읽을 때 같이 온 값) */
export function TeamDuelWatch({ duel, quiet, onOpen }: { duel: TeamDuel | null; /** 다른 겨루기를 하는 중 */ quiet?: boolean; onOpen: () => void }) {
  // 같은 판·같은 단계의 알림은 한 번 닫으면 다시 띄우지 않는다
  const [closed, setClosed] = useState("");
  if (!duel) return null;
  const { ours, theirs } = teamDuelSides(duel);
  const kind = duel.mode === "strike" ? "타격" : "퀴즈";
  const key = `${duel.id}:${duel.phase === "invite" || duel.phase === "gather" ? duel.phase : "play"}:${duel.joined}`;
  if (closed === key) return null;
  const text = duel.phase === "invite"
    ? (duel.side === 2 ? `⚔️ ${theirs.name}이(가) 팀 ${kind} 대결을 걸어 왔어요 · 한 사람 발자국 ${duel.stake}` : `⚔️ ${theirs.name}에 팀 ${kind} 대결을 걸었어요. 답을 기다려요`)
    : duel.phase === "gather"
      ? (duel.joined ? `⚔️ ${theirs.name}과(와) 팀 ${kind} 대결이 곧 시작돼요` : `⚔️ ${theirs.name}과(와) 팀 ${kind} 대결! 지금 참가할 수 있어요`)
      : duel.mode === "strike" ? `🥊 ${theirs.name}과(와) 팀 타격 대결 중!` : `⚔️ 팀 퀴즈 대결 중 · ${ours.name} ${ours.score} : ${theirs.score} ${theirs.name}`;
  // 답하거나 참가해야 하는 때는 가운데 큰 창으로(GAME-291). 겨루는 중이면(quiet) 띠로 둔다
  const call = !quiet && !duel.joined && (duel.phase === "gather" || (duel.phase === "invite" && duel.side === 2));
  if (call) return (
    <BigCall key={key} icon={duel.mode === "strike" ? "🥊" : "⚔️"} tab={`⚔️ 팀 ${kind} 대결`} onClose={() => setClosed(key)}
      title={duel.phase === "invite" ? <>{theirs.name}이(가)<br />팀 {kind} 대결을 걸어 왔어요</> : <>{theirs.name}과(와)<br />팀 {kind} 대결 모집 중!</>}
      actions={[{ label: "나중에", onClick: () => setClosed(key) }, { label: duel.phase === "invite" ? "받으러 가기" : "참가하러 가기", main: true, onClick: () => { setClosed(key); onOpen(); } }]}>
      <p>한 사람 발자국 {duel.stake}개를 걸고 겨뤄요.</p>
    </BigCall>
  );
  return (
    <div role="status" onPointerDown={(e) => e.stopPropagation()}
      className="fixed left-1/2 top-[152px] z-[100020] flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 rounded-full border-2 border-mocha bg-[#f6ecd2] py-1.5 pl-5 pr-1.5 text-sm font-bold text-ink shadow-lg">
      <button type="button" onClick={onOpen}>{text} <span className="ml-1 text-xs text-mocha-deep">{duel.phase === "invite" && duel.side === 2 ? "받으러 가기 ›" : duel.joined ? "열기 ›" : "보러 가기 ›"}</span></button>
      <button type="button" aria-label="알림 닫기" className="grid h-7 w-7 shrink-0 place-items-center rounded-full hover:bg-paper" onClick={() => setClosed(key)}>✕</button>
    </div>
  );
}
