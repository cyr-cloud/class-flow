"use client";

// 중세 왕국 OX 퀴즈존 화면 (GAME-84, 2026-12-03 사용자 요청).
// 왕좌에 앉은 왕(5분)에게만 「문제 내기」가 보이고, 문제가 나오면 모두에게 문제와 남은 시간이 뜬다.
// 시간이 끝나면 O·X 구역에 선 사람만 채점된다. 맞히면 발자국 2(하루 10라운드), 틀리면 1분 유령(다음 라운드에 풀림).
// 문제·정답·발자국은 사이트 DB가 정하고, 여기서는 보여 주기만 한다.

import { useState } from "react";
import { QUIZ_TOPICS, type QuizTopic } from "@/lib/quiz/topics";
import { OX_DAILY, OX_REWARD, OX_TOPICS } from "@/lib/space/ox";
import styles from "./SpaceRoom.module.css";

export type OxRound = { round: string; category: QuizTopic; statement: string; endsAt: number; king: string };
export type OxMine = { statement: string; answer: "O" | "X"; why: string; side: "O" | "X" | ""; joined: boolean; correct?: boolean; paid?: number; today?: number; late?: boolean; limit?: boolean } | { error: string };

export default function OxPanel({ ox, now, mine, king, kingLeft, onAsk, onClear }: {
  ox: OxRound | null; now: number; mine: OxMine | null; king: string | null; kingLeft: number | null;
  onAsk: (topic: QuizTopic) => Promise<string | null>; onClear: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ask = async (t: QuizTopic) => {
    setBusy(true); setError("");
    const err = await onAsk(t);
    setBusy(false);
    if (err) setError(err); else setPicking(false);
  };
  const left = ox ? Math.max(0, Math.ceil((ox.endsAt - now) / 1000)) : 0;

  return (
    <div className={styles.oxPanel} onPointerDown={(e) => e.stopPropagation()}>
      {ox && (
        <section className={styles.oxCard} aria-live="polite">
          <p className={styles.oxHead}>👑 {king ?? "왕"}의 OX 퀴즈 · {QUIZ_TOPICS[ox.category]}</p>
          <p className={styles.oxQ}>{ox.statement}</p>
          <p className={styles.oxTime} data-hurry={left <= 5 || undefined}><b>{left}</b>초 · 맞으면 <b>O</b> 구역, 틀리면 <b>X</b> 구역에 서 있으세요</p>
        </section>
      )}
      {!ox && mine && (
        <section className={styles.oxCard} aria-live="polite">
          {"error" in mine ? <p className={styles.oxQ}>{mine.error}</p> : <>
            <p className={styles.oxHead}>정답은 <b className={styles.oxBig}>{mine.answer}</b></p>
            <p className={styles.oxStatement}>{mine.statement}</p>
            {mine.why && <p className={styles.oxWhy}>{mine.why}</p>}
            <p className={styles.oxMine}>
              {mine.limit ? `오늘은 ${OX_DAILY}라운드를 다 했어요. 내일 또 와 주세요!`
                : mine.late ? "채점 시간이 지나 기록하지 못했어요."
                : !mine.joined ? "O·X 구역 밖에 있어서 이번 라운드는 구경만 했어요."
                : mine.correct ? `🎉 정답! ${mine.paid ? `발자국 +${mine.paid}` : "(오늘 받을 수 있는 발자국을 다 받았어요)"}`
                : "😵 아쉬워요! 1분 동안 유령이 돼요. 다음 라운드가 시작되면 풀려요."}
              {mine.joined && typeof mine.today === "number" && <small> · 오늘 {mine.today}/{OX_DAILY}라운드</small>}
            </p>
          </>}
          <button type="button" className={styles.oxClose} onClick={onClear}>닫기</button>
        </section>
      )}
      {kingLeft !== null && !ox && (
        picking ? (
          <section className={styles.oxCard}>
            <p className={styles.oxHead}>어떤 분야로 낼까요?</p>
            <div className={styles.oxTopics}>
              {OX_TOPICS.map((t) => <button key={t} type="button" disabled={busy} onClick={() => void ask(t)}>{QUIZ_TOPICS[t]}</button>)}
            </div>
            {error && <p role="alert" className={styles.oxWhy}>{error}</p>}
            <button type="button" className={styles.oxClose} onClick={() => { setPicking(false); setError(""); }}>닫기</button>
          </section>
        ) : (
          <button type="button" className={styles.oxAsk} onClick={() => setPicking(true)}>
            👑 문제 내기 <small>왕 {Math.floor(kingLeft / 60)}:{String(Math.floor(kingLeft % 60)).padStart(2, "0")} 남음 · 맞히면 🐾 {OX_REWARD}</small>
          </button>
        )
      )}
    </div>
  );
}
