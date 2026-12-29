"use client";

// 팀 텔레파시 창(GAME-167 · 2026-12-14 사용자 「주제를 주고 해당 주제에 관련된 단어 5개 적기, 팀원끼리 동시에 같은 단어 말한거 세기 … (2026-12-18부터 판 수 제한 없음 · 발자국은 하루 5판까지) 3판까지 가능하고 점수만큼 발자국 받기」).
// 작전본부 의자에 앉은 팀원에게 열린다. 서버 시계 기준으로 15초 모이기 → 60초 쓰기 → 채점.

import { useCallback, useEffect, useRef, useState } from "react";
import { telepathyRequest, type TelepathyState } from "@/lib/space/telepathy";
import { footprintsChanged } from "@/lib/footprints/changed";
import styles from "./TelepathyDialog.module.css";

export default function TelepathyDialog({ initial, onStarted, onClose }: { initial: TelepathyState; /** 내가 판을 시작했다: 다른 존의 팀원에게 알린다(GAME-291) */ onStarted?: () => void; /** 닫을 때 보고 있던 판을 알려 준다(같은 판을 다시 띄우지 않게) */ onClose: (game: TelepathyState["game"]) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState(initial);
  const [offset, setOffset] = useState(() => (initial.now ? Date.parse(initial.now) - Date.now() : 0));
  const [clock, setClock] = useState(() => Date.now());
  const [words, setWords] = useState(["", "", "", "", ""]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const paid = useRef("");
  const game = state.game;
  const now = clock + offset;

  const shown = useRef(initial.game?.id ?? "");
  const take = useCallback((next: TelepathyState) => {
    // 새 판이 시작되면 입력 칸을 비운다
    if ((next.game?.id ?? "") !== shown.current) { shown.current = next.game?.id ?? ""; setWords(["", "", "", "", ""]); setError(""); }
    setState(next);
    if (next.now) setOffset(Date.parse(next.now) - Date.now());
    if (next.game?.phase === "done" && next.game.counted && paid.current !== next.game.id) { paid.current = next.game.id; footprintsChanged(); }
  }, []);

  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);
  useEffect(() => {
    const tick = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(tick);
  }, []);
  // 진행 중에는 2초, 쉬는 동안에는 5초마다 상태를 다시 읽는다
  const live = game && game.phase !== "done";
  useEffect(() => {
    let alive = true;
    const poll = window.setInterval(() => {
      telepathyRequest("state").then((next) => { if (alive) take(next); }).catch(() => {});
    }, live ? 2000 : 5000);
    return () => { alive = false; window.clearInterval(poll); };
  }, [live, take]);

  async function run(action: "start" | "submit") {
    if (busy) return;
    setBusy(true); setError("");
    try { take(await telepathyRequest(action, action === "submit" ? words.map((w) => w.trim()) : undefined)); if (action === "start") onStarted?.(); }
    catch (e) { setError(e instanceof Error ? e.message : "잠시 뒤 다시 해 주세요."); }
    finally { setBusy(false); }
  }

  const left = state.left ?? 0;
  const phase = !game ? "idle" : game.phase === "ready" && now >= Date.parse(game.startsAt) ? "write" : game.phase;
  const secs = game ? Math.max(0, Math.ceil(((phase === "ready" ? Date.parse(game.startsAt) : Date.parse(game.deadline)) - now) / 1000)) : 0;
  const filled = words.every((w) => w.trim());
  const scores = game?.result?.scores ?? [];
  const me = scores.find((s) => s.me);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="telepathy-title" onClose={() => onClose(state.game)}
      onKeyDown={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <header className={styles.header}>
        <div>
          <h2 id="telepathy-title">🔮 팀 텔레파시</h2>
          <p>{left > 0 ? <>오늘 발자국 받는 판 {left} / 5</> : <>오늘 발자국 5판을 다 받았어요 · 연습 게임은 계속 할 수 있어요</>} · 같은 단어를 적은 사람 수가 점수예요</p>
        </div>
        <button type="button" className={styles.close} aria-label="닫기" onClick={() => dialog.current?.close()}>✕</button>
      </header>

      {phase === "idle" && (
        <section className={styles.body}>
          <p className={styles.lead}>주제가 나오면 떠오르는 단어 5개를 적어요. 서로 상의하지 않기!</p>
          <ul className={styles.rules}>
            <li>내 단어마다, 그 단어를 적은 팀원 수(나 포함)만큼 점수를 받아요.</li>
            <li>내 점수만큼 발자국을 받아요(하루 5판까지, 그 뒤로는 점수만). 2명 이상 내야 한 판으로 쳐요.</li>
            <li>띄어쓰기와 영어 대소문자만 다르면 같은 단어예요.</li>
          </ul>
          <button type="button" className={styles.main} disabled={busy} onClick={() => run("start")}>
            {left < 1 ? "텔레파시 시작 (연습)" : "텔레파시 시작"}
          </button>
        </section>
      )}

      {phase === "ready" && (
        <section className={styles.body}>
          <p className={styles.count} aria-live="polite">{secs}</p>
          <p className={styles.lead}>곧 주제가 나와요. 팀원들이 모이는 중이에요!</p>
        </section>
      )}

      {phase === "write" && game && (
        <section className={styles.body}>
          <div className={styles.topic}>
            <small>주제</small>
            <b>{game.topic ?? "…"}</b>
            <span role="timer" data-hurry={secs <= 10 || undefined}>{secs}초</span>
          </div>
          {game.mine ? (
            <>
              <ul className={styles.sent}>{game.mine.map((w, i) => <li key={i}>{w}</li>)}</ul>
              <p className={styles.lead} aria-live="polite">냈어요! 팀원을 기다리는 중이에요 ({game.sent} / {state.present ?? state.members ?? "?"}명)</p>
            </>
          ) : (
            <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (filled) run("submit"); }}>
              {words.map((w, i) => (
                <input key={i} value={w} maxLength={20} autoFocus={i === 0} aria-label={`단어 ${i + 1}`} placeholder={`단어 ${i + 1}`}
                  autoComplete="off" onChange={(e) => setWords((v) => v.map((x, j) => (j === i ? e.target.value : x)))} />
              ))}
              <button type="submit" className={styles.main} disabled={busy || !filled || !game.topic}>단어 5개 내기</button>
            </form>
          )}
        </section>
      )}

      {phase === "done" && game && (
        <section className={styles.body}>
          <div className={styles.topic}><small>주제</small><b>{game.topic}</b></div>
          {game.counted ? (
            <>
              <p className={styles.lead} aria-live="polite">
                {me ? <>내 점수 <b>{me.score}점</b> → {game.paid !== false ? <>발자국 {me.score}</> : "연습 판이라 발자국은 없어요"}</> : "이번 판에는 단어를 내지 않았어요."} · 팀 합계 {game.result?.total ?? 0}점
              </p>
              <ul className={styles.scores}>
                {scores.map((s, i) => (
                  <li key={i} data-me={s.me || undefined}>
                    <b>{s.name}{s.me ? " (나)" : ""}</b><em>{s.score}점</em>
                    <span>{s.words.map((x, j) => <i key={j} data-n={Math.min(x.n, 4)}>{x.w}<sup>{x.n}</sup></i>)}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className={styles.lead}>2명 이상 단어를 내야 한 판으로 쳐요. 이번 판은 세지 않았어요.</p>
          )}
          <button type="button" className={styles.main} disabled={busy} onClick={() => run("start")}>
            {left < 1 ? "한 판 더 (연습)" : "한 판 더"}
          </button>
        </section>
      )}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </dialog>
  );
}
