"use client";

// 강아지가 내는 퀴즈 (GAME-49). 한 마리당 하루 한 문제. 틀리면 그 친구만 그날 끝이고 다른 친구 문제는 계속 풀 수 있다(2026-12-04 고침). 채점은 서버가 한다.

import { useCallback, useEffect, useRef, useState } from "react";
import { levelOf, type Footprints } from "@/lib/footprints/level";
import type { QuizResult, QuizState } from "@/lib/quiz/model";
import { footprintsChanged } from "@/lib/footprints/changed";
import LevelBar from "@/components/LevelBar";
import { FANTASY_NPC_IDS, GOLMOK_NPC_IDS, MEDIEVAL_NPC_IDS, OFFICE_NPC_IDS } from "@/lib/space/npcs";
import styles from "./Quiz.module.css";

const NUMBERS = ["①", "②", "③", "④"];

async function post<T>(action: string, body: unknown): Promise<T> {
  const r = await fetch(`/api/space/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  if (action === "answer") footprintsChanged();
  return data as T;
}

export default function QuizDialog({ id, npc, image, onClose, onAnswered }: { id: string; npc: string; image: string; onClose: () => void; onAnswered: (id: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [quiz, setQuiz] = useState<QuizState | null>(null);
  const [mine, setMine] = useState<Footprints | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  // 물의 가호로 다시 고를 때 이미 틀린 보기
  const [tried, setTried] = useState<number[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setMessage("");
    setResult(null);
    setPicked(null);
    setTried([]);
    try {
      const d = await post<{ quiz: QuizState; footprints: Footprints | null }>("quiz", { npc: id });
      setQuiz(d.quiz);
      setMine(d.footprints);
    } catch (e) { setMessage(e instanceof Error ? e.message : "문제를 불러오지 못했어요."); }
  }, [id]);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- 열자마자 문제를 받아 온다
  useEffect(() => { void load(); }, [load]);

  async function answer(n: number) {
    if (quiz?.state !== "ask" || busy || result) return;
    setBusy(true);
    setPicked(n);
    setMessage("");
    try {
      const d = await post<{ result: QuizResult; footprints: Footprints | null }>("answer", { id: quiz.id, choice: n, npc: id });
      if (d.result.retry) {
        setTried((t) => [...t, n]);
        const removed = d.result.removed;
        if (removed) setQuiz((q) => (q?.state === "ask" ? { ...q, removed } : q));
        setPicked(null);
        return;
      }
      setResult(d.result);
      onAnswered(id);
      if (d.footprints) setMine(d.footprints);
    } catch (e) {
      setPicked(null);
      setMessage(e instanceof Error ? e.message : "채점하지 못했어요.");
    } finally { setBusy(false); }
  }

  const right = result?.right ?? quiz?.right ?? 0, limit = quiz?.limit ?? 6;
  const level = mine && levelOf(mine.earned);
  // 중세 고양이(GAME-81)는 Python 문제: 첫 줄은 질문, 나머지 줄은 코드라 고정폭 글꼴로(들여쓰기는 U+00A0)
  const cat = MEDIEVAL_NPC_IDS.includes(id);
  // 판타지 숲 동물(2026-12-06 사용자 「강아지가 아닐텐데」): 부르는 말과 2배 안내를 존에 맞춘다
  const forest = FANTASY_NPC_IDS.includes(id);
  // 골목 길고양이(GAME-277): 데이터 분석 · SQL 문제. SQL은 첫 줄이 질문, 나머지 줄이 표와 쿼리
  const alley = GOLMOK_NPC_IDS.includes(id);
  const pal = forest ? "숲 동물" : cat || alley ? "고양이" : "강아지";
  // 마을 강아지(GAME-130, 2026-12-08 사용자 「마을 존은 캐릭터의 직업 의상을 입고 퀴즈를 맞추면 2배」)
  const family = alley ? " 🏮 골목 마을 식구라서 2배!" : forest ? " 🗺️ 판타지 모험대 식구라서 2배!" : cat ? " 🏰 중세 왕국 식구라서 2배!" : OFFICE_NPC_IDS.includes(id) ? " 🏢 오피스 식구라서 2배!" : " 💼 직업 의상을 입어서 2배!";
  const [ask, ...code] = quiz?.state === "ask" ? quiz.question.split(/\r?\n/) : [""];

  return (
    <dialog ref={ref} className={styles.quiz} aria-label={`${npc}의 퀴즈`} onClose={onClose} onPointerDown={(e) => { e.stopPropagation(); if (e.target === ref.current) ref.current?.close(); }}>
      <div className={styles.top}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt="" draggable={false} />
        <div>
          <h2>{npc}의 퀴즈</h2>
          <p className={styles.dots} aria-label={`오늘 ${limit}문제 중 ${right}문제 맞힘`}>{Array.from({ length: limit }, (_, i) => <i key={i} data-on={i < right}>🐾</i>)}</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()}>✕</button>
      </div>

      {quiz?.state === "ask" && (
        <>
          {(cat || alley) && code.length ? <><p className={styles.question}>{ask}</p>{alley ? <div className={styles.sql}>{code.join("\n").split("\n\n").map((b, i) => <pre key={i}>{b}</pre>)}</div> : <pre className={styles.code}>{code.join(String.fromCharCode(10))}</pre>}</> : <p className={styles.question}>{quiz.question}</p>}
          <ol className={styles.options} data-short={alley && quiz.options.every((o) => o.length <= 5)}>
            {quiz.options.map((o, i) => {
              const gone = !!quiz.removed?.includes(i + 1) && !result;
              return (
              <li key={o}>
                <button type="button" disabled={busy || !!result || gone || tried.includes(i + 1)} aria-pressed={picked === i + 1}
                  data-mark={result ? (result.answer === i + 1 ? "right" : picked === i + 1 || tried.includes(i + 1) ? "wrong" : undefined) : tried.includes(i + 1) ? "wrong" : gone ? "gone" : undefined}
                  onClick={() => void answer(i + 1)}>
                  <b aria-hidden="true">{NUMBERS[i]}</b><span>{o}</span>
                  {result && result.answer === i + 1 && <em>정답</em>}
                  {gone && <em>✨ 가호가 지운 보기</em>}
                </button>
              </li>
              );
            })}
          </ol>
        </>
      )}
      <div className={styles.result} role="status" aria-live="polite">
        {!quiz && !message && <p>문제를 고르고 있어요…</p>}
        {tried.length > 0 && !result && <p><b>💧 물의 가호! 한 번 더 골라 봐.</b> 다시 맞히면 보상은 그대로야.</p>}
        {message && <p>{message} <button type="button" className={styles.again} onClick={() => void load()}>다시</button></p>}
        {quiz?.state === "wrong" && <p><b>오늘 기회는 끝났어.</b> 내일 다시 만나면 새 문제를 낼게!</p>}
        {quiz?.state === "done" && <p><b>나는 오늘 문제를 다 냈어!</b> 다른 {pal}에게도 가 볼래?</p>}
        {quiz?.state === "full" && <p><b>오늘 여섯 문제를 모두 풀었어!</b> 내일 또 놀러 와!</p>}
        {quiz?.state === "empty" && <p><b>준비한 문제를 다 풀었어.</b> 새 문제를 준비하고 있을게!</p>}
        {result && (
          <p><b>{result.correct ? `맞았어! 발자국 +${result.gained}` : "아쉬워! 내 문제는 내일 다시 낼게."}</b>{result.correct && result.bonus && result.gained > 0 && <b>{family}</b>}{!!result.woodBonus && <b> · 나무 가호 +{result.woodBonus}</b>}{alley && result.correct && <b> 🐟 츄르 1개도 받았어!</b>} {result.why}{result.correct ? (right < limit ? ` 다른 ${pal}에게도 가 봐!` : " 오늘 문제를 모두 풀었어!") : ` 다른 ${pal} 문제는 아직 풀 수 있어!`}</p>
        )}
      </div>
      <div className={styles.end}>
        {level && mine && <div className={styles.mine}><LevelBar earned={mine.earned} className={styles.exp} /><p>🐾 발자국 <b>{mine.balance}</b></p></div>}
        {(!!result || (quiz && quiz.state !== "ask")) && <button type="button" autoFocus onClick={() => ref.current?.close()}>닫기</button>}
      </div>
    </dialog>
  );
}
