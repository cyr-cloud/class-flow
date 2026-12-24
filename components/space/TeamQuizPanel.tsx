"use client";

// 오피스 조별 퀴즈 화면(GAME-284, 2026-12-24 사용자 「이 사장 자리에 앉으면 조별 퀴즈 낼수있게」 「조에서 한명이라도 맞추면 그 조에 점수」).
// 강사(관리자)가 대표 자리에 앉으면 출제 패널(TeamQuizHost)이 열리고, 오피스에 있는 사람에게는 문제 팝업(TeamQuizPopup)이 뜬다.
// 채점 · 점수는 마을 서버가 한다. 이 화면은 고른 번호를 보내고 서버가 보낸 결과를 보여 주기만 한다.

import { useState, useSyncExternalStore } from "react";
import { DEFAULT_TEAM_QUIZ_SETS, PLACEHOLDER, TEAM_QUIZ_MULTS, TEAM_QUIZ_TEAMS, hasPlaceholder, multCall, multOf, savedTeamQuizSets, teamQuizName, type TeamQuizQuestion, type TeamQuizSet, type TeamQuizWire } from "@/lib/space/teamQuiz";
import styles from "./TeamQuiz.module.css";

const NUMBERS = ["①", "②", "③", "④"];
export type TeamQuizCall = (event: string, payload?: unknown) => Promise<{ ok: boolean; error?: string; team?: string }>;

const copySet = (s: TeamQuizSet): TeamQuizSet => ({ ...s, questions: s.questions.map((q) => ({ ...q, choices: [...q.choices] as TeamQuizQuestion["choices"] })) });
const blank = (): TeamQuizQuestion => ({ question: "", choices: ["", "", "", ""], answer: 0 });

/** 점수판: 이번 문항에 참여했거나 점수가 있는 조. 같은 점수는 같은 등수 */
function Board({ quiz, names }: { quiz: TeamQuizWire; names?: Record<string, string> }) {
  const rows = quiz.last && quiz.phase === "reveal" ? quiz.last.rows : [];
  const ids = [...new Set([...Object.keys(quiz.scores).filter((k) => quiz.scores[k] > 0), ...rows.map((r) => r.team)])];
  const list = ids.map((team) => ({ team, score: quiz.scores[team] ?? 0, row: rows.find((r) => r.team === team) })).sort((a, b) => b.score - a.score || a.team.localeCompare(b.team, "en", { numeric: true }));
  if (!list.length) return <p className={styles.note}>아직 점수를 얻은 조가 없어요.</p>;
  const rankOf = (score: number) => 1 + list.filter((x) => x.score > score).length;
  return (
    <div className={styles.board} role="table" aria-label="조별 점수판">
      {list.map((r) => {
        const rank = rankOf(r.score);
        return (
          <div key={r.team} className={styles.row} data-top={rank === 1 && r.score > 0 || undefined} role="row">
            <span className={styles.rank}>{r.score > 0 ? `${rank}위` : "-"}</span>
            <span>{teamQuizName(r.team, names)}</span>
            <span className={styles.mark} data-ok={r.row?.correct || undefined}>{r.row ? (r.row.correct ? `맞힘 ${r.row.right}/${r.row.picked}명${r.row.first ? " · 가장 먼저" : ""}` : `못 맞힘 0/${r.row.picked}명`) : quiz.phase === "reveal" ? "참여 안 함" : ""}</span>
            <span className={styles.score}>{r.score}점{r.row?.gained ? <small> +{r.row.gained}</small> : null}</span>
          </div>
        );
      })}
    </div>
  );
}

function Final({ quiz, names }: { quiz: TeamQuizWire; names?: Record<string, string> }) {
  const list = quiz.final ?? [];
  return list.length ? (
    <div className={styles.board} aria-label="최종 순위">
      {list.map((r) => (
        <div key={r.team} className={styles.row} data-top={r.rank === 1 || undefined}>
          <span className={styles.rank}>{r.rank === 1 ? "🏆 1위" : `${r.rank}위`}</span>
          <span>{teamQuizName(r.team, names)}</span><span />
          <span className={styles.score}>{r.score}점</span>
        </div>
      ))}
    </div>
  ) : <p className={styles.note}>점수를 얻은 조가 없어요.</p>;
}

/** 학생 화면: 문제가 나오면 팝업. 한 번 고르면 바꿀 수 없다 */
export function TeamQuizPopup({ quiz, zoneTeam, names, call }: { quiz: TeamQuizWire; zoneTeam: string | null; names?: Record<string, string>; call: TeamQuizCall }) {
  const [team, setTeam] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState("");
  const key = `${quiz.no}:${quiz.phase}`;
  if (hidden === key) return null;
  const myTeam = quiz.mine?.team ?? zoneTeam ?? team;
  const pick = async (n: number) => {
    if (busy || quiz.mine) return;
    if (!myTeam) { setError("먼저 우리 조를 골라 주세요."); return; }
    setBusy(true); setError("");
    const r = await call("tquiz:pick", { choice: n, team: myTeam });
    setBusy(false);
    if (!r.ok) setError(r.error ?? "고르지 못했어요.");
  };
  const last = quiz.phase === "reveal" ? quiz.last : undefined;
  return (
    <section className={styles.card} aria-live="polite" onPointerDown={(e) => e.stopPropagation()}>
      <p className={styles.head}>
        <span>🏢 조별 퀴즈{quiz.question ? ` · ${quiz.question.no}번 문제` : last ? ` · ${last.no}번 정답` : ""}</span>
        <button type="button" onClick={() => setHidden(key)}>닫기</button>
      </p>
      {quiz.phase === "idle" && <p className={styles.q}>강사님이 곧 문제를 내요. 우리 조 자리에 앉아 기다려 주세요!</p>}
      {quiz.phase === "ask" && quiz.question && <>
        {multCall(quiz.question.x) && <p className={styles.call} data-x={multOf(quiz.question.x)}>{multCall(quiz.question.x)}</p>}
        <p className={styles.q}>{quiz.question.question}</p>
        {!quiz.mine && !zoneTeam && (
          <label className={styles.teamPick}>우리 조
            <select value={team} onChange={(e) => setTeam(e.target.value)}>
              <option value="">고르기</option>
              {TEAM_QUIZ_TEAMS.map((t) => <option key={t} value={t}>{teamQuizName(t, names)}</option>)}
            </select>
          </label>
        )}
        <div className={styles.choices}>
          {quiz.question.choices.map((c, i) => (
            <button key={i} type="button" className={styles.choice} disabled={busy || !!quiz.mine} data-picked={quiz.mine?.choice === i || undefined} onClick={() => void pick(i)}>{NUMBERS[i]} {c}</button>
          ))}
        </div>
        <p className={styles.note}>{quiz.mine ? <>{teamQuizName(quiz.mine.team, names)}으로 <b>{NUMBERS[quiz.mine.choice]}</b>을 골랐어요. 정답 공개를 기다려요.</> : <>{myTeam ? <><b>{teamQuizName(myTeam, names)}</b> · </> : null}조원 중 한 명이라도 맞히면 조 점수 +{multOf(quiz.question.x)} · 한 번 고르면 바꿀 수 없어요</>}</p>
        {error && <p role="alert" className={styles.error}>{error}</p>}
      </>}
      {last && <>
        <p className={styles.q}>{last.question}</p>
        <div className={styles.choices}>
          {last.choices.map((c, i) => (
            <div key={i} className={styles.choice} data-right={i === last.answer || undefined} data-wrong={quiz.mine?.choice === i && i !== last.answer || undefined}>{NUMBERS[i]} {c}<small>{last.counts[i]}명{quiz.mine?.choice === i ? " · 내가 고름" : ""}</small></div>
          ))}
        </div>
        <p className={styles.note}>정답은 <b>{NUMBERS[last.answer]}</b>{quiz.mine ? (quiz.mine.choice === last.answer ? " · 🎉 맞혔어요!" : " · 아쉬워요!") : ""}</p>
        <Board quiz={quiz} names={names} />
      </>}
      {quiz.phase === "done" && <><p className={styles.q}>🏆 최종 순위</p><Final quiz={quiz} names={names} /></>}
    </section>
  );
}

/** 강사 출제 패널: 대표 자리에 앉은 관리자에게만 */
export function TeamQuizHost({ quiz, names, call }: { quiz: TeamQuizWire | null; names?: Record<string, string>; call: TeamQuizCall }) {
  const saved = useSyncExternalStore(savedTeamQuizSets.subscribe, savedTeamQuizSets.read, savedTeamQuizSets.server);
  const sets = [...DEFAULT_TEAM_QUIZ_SETS, ...saved];
  const [work, setWork] = useState<TeamQuizSet>(() => copySet(DEFAULT_TEAM_QUIZ_SETS[0]));
  const [qi, setQi] = useState(0);
  const [asked, setAsked] = useState<number[]>([]);
  const [folded, setFolded] = useState(false);
  const [bonus, setBonus] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const q = work.questions[qi] ?? blank();

  const run = async (event: string, payload?: unknown) => {
    setBusy(true); setError("");
    const r = await call(event, payload);
    setBusy(false);
    if (!r.ok) setError(r.error ?? "하지 못했어요.");
    return r.ok;
  };
  const choose = (id: string) => { const s = sets.find((x) => x.id === id); if (s) { setWork(copySet(s)); setQi(0); setAsked([]); setError(""); } };
  const edit = (next: Partial<TeamQuizQuestion>) => setWork((w) => ({ ...w, questions: w.questions.map((x, i) => (i === qi ? { ...x, ...next } : x)) }));
  const editChoice = (i: number, v: string) => edit({ choices: q.choices.map((c, j) => (j === i ? v : c)) as TeamQuizQuestion["choices"] });
  const add = () => { setWork((w) => ({ ...w, questions: [...w.questions, blank()] })); setQi(work.questions.length); };
  const ask = async () => {
    if (hasPlaceholder(q)) { setError(`「${PLACEHOLDER}」 자리를 바꿔서 내 주세요.`); return; }
    if (await run("tquiz:ask", q)) { setAsked((a) => [...new Set([...a, qi])]); if (qi + 1 < work.questions.length) setQi(qi + 1); }
  };
  const save = () => {
    const mine = work.id.startsWith("my-");
    const title = mine ? work.title : `${work.title.replace(/\(예시.*\)$/, "").trim()} 내 묶음`;
    const set = { ...work, id: mine ? work.id : `my-${Date.now().toString(36)}`, title };
    savedTeamQuizSets.save(set);
    setWork(copySet(set));
  };

  if (folded) return <button type="button" className={styles.open} onClick={() => setFolded(false)} onPointerDown={(e) => e.stopPropagation()}>🏢 조별 퀴즈 패널 열기<small>대표 자리 · 강사만 보여요</small></button>;

  const live = quiz && quiz.phase !== "done";
  return (
    <section className={styles.card} data-host onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <p className={styles.head}><span>🏢 조별 퀴즈 내기 · 강사만 보여요</span><button type="button" onClick={() => setFolded(true)}>접기</button></p>

      {!quiz && <>
        <p className={styles.note}>오피스에 있는 사람에게 문제가 떠요. 조는 지금 서 있는 팀 구역(1팀~11팀)으로 정해지고, 복도에 있으면 문제 화면에서 골라요.</p>
        <label className={styles.toggle}><input type="checkbox" checked={bonus} onChange={(e) => setBonus(e.target.checked)} />가장 먼저 맞힌 조 +1 보너스(배수도 곱함)</label>
        <div className={styles.actions}><button type="button" className={`${styles.btn} ${styles.primary}`} disabled={busy} onClick={() => void run("tquiz:start", { bonus })}>조별 퀴즈 시작</button></div>
      </>}

      {live && <>
        <label className={styles.toggle}><input type="checkbox" checked={quiz.bonus} disabled={busy} onChange={(e) => void run("tquiz:bonus", e.target.checked)} />가장 먼저 맞힌 조 +1 보너스(배수도 곱함)</label>
        <div className={styles.field}>
          <label htmlFor="tq-set">문항 묶음</label>
          <select id="tq-set" value={sets.some((s) => s.id === work.id) ? work.id : ""} onChange={(e) => choose(e.target.value)}>
            {!sets.some((s) => s.id === work.id) && <option value="">{work.title}</option>}
            {sets.map((s) => <option key={s.id} value={s.id}>{s.title} · {s.questions.length}문항</option>)}
          </select>
        </div>
        <div className={styles.list} aria-label="문항 고르기">
          {work.questions.map((_, i) => <button key={i} type="button" data-on={i === qi || undefined} data-done={asked.includes(i) || undefined} onClick={() => setQi(i)}>{i + 1}{multOf(work.questions[i].x) > 1 && <small> x{multOf(work.questions[i].x)}</small>}</button>)}
          <button type="button" onClick={add} aria-label="문항 더하기">＋</button>
        </div>
        <div className={styles.field}>
          <label htmlFor="tq-q">{qi + 1}번 문제</label>
          <textarea id="tq-q" value={q.question} maxLength={200} onChange={(e) => edit({ question: e.target.value })} />
          <span className={styles.mults} role="radiogroup" aria-label="점수 배수">
            <b>점수 배수</b>
            {TEAM_QUIZ_MULTS.map((m) => <button key={m} type="button" role="radio" aria-checked={multOf(q.x) === m} data-on={multOf(q.x) === m || undefined} data-x={m} onClick={() => edit({ x: m })}>x{m}{m === 4 ? " 역전" : ""}</button>)}
          </span>
          <label>보기 · 정답에 ● 표시</label>
          {q.choices.map((c, i) => (
            <span key={i} className={styles.opt}>
              <input type="radio" name="tq-answer" checked={q.answer === i} onChange={() => edit({ answer: i })} aria-label={`${NUMBERS[i]}을 정답으로`} />
              <input type="text" value={c} maxLength={80} placeholder={`보기 ${NUMBERS[i]}`} onChange={(e) => editChoice(i, e.target.value)} aria-label={`보기 ${NUMBERS[i]}`} />
            </span>
          ))}
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.btn} onClick={save}>이 묶음 저장</button>
          {work.id.startsWith("my-") && <button type="button" className={styles.btn} onClick={() => { savedTeamQuizSets.remove(work.id); choose(DEFAULT_TEAM_QUIZ_SETS[0].id); }}>묶음 지우기</button>}
          <button type="button" className={`${styles.btn} ${styles.primary}`} disabled={busy || quiz.phase === "ask"} onClick={() => void ask()}>{qi + 1}번 문제 내기</button>
        </div>

        {quiz.phase === "ask" && quiz.question && <>
          <p className={styles.q}>{quiz.question.no}번 · {quiz.question.question}{multOf(quiz.question.x) > 1 && <small className={styles.xTag}> x{multOf(quiz.question.x)}</small>}</p>
          <p className={styles.note}>고른 사람 <b>{quiz.total ?? 0}명</b></p>
          <div className={styles.counts}>{Object.entries(quiz.answered ?? {}).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })).map(([t, n]) => <span key={t}>{teamQuizName(t, names)} <b>{n}</b></span>)}</div>
        </>}
        {quiz.phase === "reveal" && quiz.last && <><p className={styles.q}>{quiz.last.no}번 정답 {NUMBERS[quiz.last.answer]} · 점수판</p><Board quiz={quiz} names={names} /></>}
        {quiz.phase !== "reveal" && quiz.phase !== "ask" && <Board quiz={quiz} names={names} />}
        <div className={styles.actions}>
          <button type="button" className={styles.btn} disabled={busy} onClick={() => void run("tquiz:end")}>끝내기 · 최종 순위</button>
          <button type="button" className={`${styles.btn} ${styles.primary}`} disabled={busy || quiz.phase !== "ask"} onClick={() => void run("tquiz:reveal")}>정답 공개</button>
        </div>
      </>}

      {quiz?.phase === "done" && <>
        <p className={styles.q}>🏆 최종 순위</p>
        <Final quiz={quiz} names={names} />
        <div className={styles.actions}><button type="button" className={styles.btn} disabled={busy} onClick={() => { setAsked([]); void run("tquiz:close"); }}>판 치우기</button></div>
      </>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </section>
  );
}
