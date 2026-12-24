"use client";

// 오피스 벽 리더보드(GAME-284, 2026-12-24 사용자 「옆에 조별 리더보드 만들어주고 실시간으로 점수 올라가면 리더보드 위로 올라가는거 보여주면 좋겠어
// 매 퀴즈 끝날때마다 긴장감있게」). 대표 자리 오른쪽 벽에 걸린 전광판. 마을 안 좌표로 그려 오피스에 있는 모두에게 보인다.
// 정답 공개 → 두근두근(뜸) → 오른 점수가 뛰어오름 → 순위가 바뀐 줄이 위로 미끄러져 올라감(▲). 점수는 서버가 보낸 값만 쓴다.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { boardRows, multCall, multOf, teamQuizName, type TeamQuizWire } from "@/lib/space/teamQuiz";
import styles from "./TeamQuizBoard.module.css";

/** 벽에 거는 자리(마을 좌표). 대표 책상(2230~2470) 오른쪽 · 화분(2645~) 위 벽 */
export const TEAM_QUIZ_BOARD_SPOT = { left: 2478, top: 520, width: 380 };
const ROW_H = 40;
/** 공개 뒤 단계: 뜸 → 점수 오름 → 줄 이동 */
const DRUM_MS = 1800, COUNT_MS = 1100;
type Stage = "drum" | "count" | "move";

/** 숫자가 from에서 to로 올라간다. 글자는 React가 아니라 여기서만 고친다(React 글자와 섞이면 옛 값이 남는다) */
function CountUp({ from, to, run }: { from: number; to: number; run: boolean }) {
  const el = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const node = el.current;
    if (!node) return;
    if (!run || from === to) { node.textContent = String(run ? to : from); return; }
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / COUNT_MS);
      node.textContent = String(Math.round(from + (to - from) * (1 - (1 - k) ** 3)));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [from, to, run]);
  return <span ref={el} />;
}

export function TeamQuizBoard({ quiz, names }: { quiz: TeamQuizWire; names?: Record<string, string> }) {
  const last = quiz.phase === "reveal" ? quiz.last : undefined;
  const key = last ? `r${last.no}` : "";
  const [shown, setShown] = useState<{ key: string; stage: Stage }>({ key: "", stage: "move" });
  const stage: Stage = !last ? "move" : shown.key === key ? shown.stage : "drum";
  useEffect(() => {
    if (!key) return;
    const a = setTimeout(() => setShown({ key, stage: "count" }), DRUM_MS);
    const b = setTimeout(() => setShown({ key, stage: "move" }), DRUM_MS + COUNT_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [key]);

  const rows = boardRows(quiz.scores, quiz.played ?? [], last?.before);
  // 뜸 · 점수 오르는 동안은 공개 직전 순서로, 그 뒤에 새 순서로 줄이 미끄러진다
  const before = [...rows].sort((a, b) => b.prevScore - a.prevScore || a.team.localeCompare(b.team, "en", { numeric: true }));
  const order = stage === "move" ? rows : before;
  const slot = new Map(order.map((r, i) => [r.team, i]));
  const x = multOf(last?.x ?? quiz.question?.x);
  const call = multCall(x);
  const done = quiz.phase === "done";

  return (
    <div className={styles.board} data-done={done || undefined} aria-label="조별 리더보드" style={{ left: TEAM_QUIZ_BOARD_SPOT.left, top: TEAM_QUIZ_BOARD_SPOT.top, width: TEAM_QUIZ_BOARD_SPOT.width, zIndex: 1000 }}>
      <p className={styles.title}>{done ? "🏆 최종 순위" : "🏢 조별 리더보드"}</p>
      <p className={styles.sub}>
        {done ? "수고했어요!" : quiz.phase === "ask" && quiz.question ? <>{quiz.question.no}번 문제 · 고른 사람 {quiz.total ?? 0}명</> : last ? <>{last.no}번 정답 공개</> : "문제를 기다리는 중"}
      </p>
      {done && rows[0]?.score > 0 && <p className={styles.champ}>{rows.filter((r) => r.rank === 1).map((r) => teamQuizName(r.team, names)).join(" · ")}<small>{rows[0].score}점</small></p>}
      {!done && call && (quiz.phase === "ask" || stage !== "move") && <p className={styles.call} data-x={x}>{call}</p>}
      {stage === "drum" && last && <p className={styles.drum}>두근두근…</p>}
      {rows.length ? (
        <div className={styles.rows} style={{ height: rows.length * ROW_H }}>
          {rows.map((r) => {
            const rank = stage === "move" ? r.rank : r.prevRank ?? r.rank;
            const up = stage === "move" && r.prevRank !== null && r.rank < r.prevRank ? r.prevRank - r.rank : 0;
            const top = rank === 1 && (stage === "move" ? r.score : r.prevScore) > 0;
            return (
              <div key={r.team} className={styles.row} data-top={top || undefined} data-up={up || undefined} data-big={done && r.rank === 1 || undefined} style={{ transform: `translateY(${(slot.get(r.team) ?? 0) * ROW_H}px)` }}>
                <span className={styles.rank}>{done && r.rank === 1 ? "🏆" : (stage === "move" ? r.score : r.prevScore) > 0 ? `${rank}위` : "-"}</span>
                <span className={styles.name}>{teamQuizName(r.team, names)}</span>
                {up > 0 && <span className={styles.up}>▲{up}</span>}
                {stage !== "drum" && r.gained > 0 && <span className={styles.gain} data-x={x}>+{r.gained}</span>}
                <span className={styles.score}><CountUp from={r.prevScore} to={r.score} run={stage !== "drum"} />점</span>
              </div>
            );
          })}
        </div>
      ) : <p className={styles.empty}>아직 점수가 없어요</p>}
    </div>
  );
}
