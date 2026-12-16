"use client";

// 중세 왕국 훈련장 파이썬 단계형 훈련(GAME-88, 2026-12-03 사용자 요청).
// 「빈칸 -> 한문장 채우기 -> 코드 다 작성 식으로 훈련」 · 「상한 도달후에도 더 공부하고 싶으면 보상 없이 계속 공부하게 해줘」
// 1단계 빈칸은 서버가 글자로 채점하고, 2·3단계는 이 브라우저에서 파이썬을 돌린 출력을 서버가 정답 출력과 비교한다.
// 발자국은 DB 함수가 정한다. 훈련만의 상한은 없앴고(2026-12-04 「퀴즈 상한 풀고 공부로 계속 모으게, 대신 하루 상한은 못 넘김」) 하루 1000 뒤에도 풀 수 있다(발자국만 0).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { clearTrainDraft, readTrainAnswer, saveTrainAnswer, trainAnswerKey } from "@/lib/space/trainAnswers";
import { footprintsChanged } from "@/lib/footprints/changed";
import { splitBlanks, TRAIN_STAGES, type TrainStage } from "@/lib/space/trainRules";
import type { Train, TrainAnswer, TrainProblem, TrainResult } from "@/lib/space/train";
import TrainCheer from "./TrainCheer";
import { checkNote, sameOut, type TrainCheck } from "@/lib/space/trainChecks";
import FocusBar from "./FocusBar";

type Run = { ok: boolean; out: string; error?: string; failed?: TrainCheck[] | null };
const RUN_LIMIT = 8000; // 끝나지 않는 코드(무한 반복)는 8초 뒤 끊는다

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/train", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw new Error(d?.message ?? "훈련장에 닿지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

/** 브라우저 파이썬. 처음 2·3단계를 열 때 받아 둔다(조금 걸린다) */
function usePython() {
  const worker = useRef<Worker | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const stateRef = useRef(state);
  useEffect(() => { stateRef.current = state; }, [state]);
  const waits = useRef(new Map<string, (r: Run) => void>());
  const make = useCallback(() => {
    const w = new Worker("/py-worker.js");
    w.onmessage = (e: MessageEvent<{ id: string; ok: boolean; out?: string; error?: string; failed?: TrainCheck[] | null }>) => {
      const { id, ok, out = "", error, failed } = e.data;
      if (id === "boot") { setState(ok ? "ready" : "error"); return; }
      waits.current.get(id)?.({ ok, out, error, failed }); waits.current.delete(id);
    };
    w.onerror = () => setState("error");
    worker.current = w;
    return w;
  }, []);
  const boot = useCallback(() => {
    if (worker.current) return;
    setState("loading");
    make().postMessage({ id: "boot" });
  }, [make]);
  const run = useCallback((code: string) => new Promise<Run>((resolve) => {
    if (!worker.current) boot();
    const id = crypto.randomUUID();
    let timer = 0;
    waits.current.set(id, (r) => { window.clearTimeout(timer); resolve(r); });
    worker.current!.postMessage({ id, code });
    // 파이썬을 받는 중에는 기다리고, 다 받은 뒤 실행이 8초를 넘으면 일꾼을 멈추고 새로 만든다
    const watch = () => {
      if (!waits.current.has(id)) return;
      if (worker.current && stateRef.current !== "ready") { timer = window.setTimeout(watch, 500); return; }
      timer = window.setTimeout(() => {
        if (!waits.current.has(id)) return;
        waits.current.delete(id);
        worker.current?.terminate(); worker.current = null; setState("idle");
        resolve({ ok: false, out: "", error: "8초 안에 끝나지 않아 멈췄어요. 끝나지 않는 반복문이 있는지 확인해 보세요." });
      }, RUN_LIMIT);
    };
    watch();
  }), [boot]);
  // 코드 검사(GAME-156): 못 지킨 검사들. 검사하지 못하면 null(그때는 출력만 본다)
  const check = useCallback((code: string, checks: TrainCheck[]) => new Promise<TrainCheck[] | null>((resolve) => {
    if (!worker.current) boot();
    const id = crypto.randomUUID();
    const timer = window.setTimeout(() => { waits.current.delete(id); resolve(null); }, 15000);
    waits.current.set(id, (r) => { window.clearTimeout(timer); resolve(r.ok && Array.isArray(r.failed) ? r.failed : null); });
    worker.current!.postMessage({ id, code, checks });
  }), [boot]);
  // 화면이 사라지면 일꾼도 멈춘다. 다시 붙을 때(개발 모드의 두 번 붙이기 포함) 새로 만들도록 비운다
  useEffect(() => () => { worker.current?.terminate(); worker.current = null; }, []);
  return { state, boot, run, check };
}

const doneOf = (p: TrainProblem, s: TrainStage) => p.done.find((d) => d.stage === s);
const openStage = (p: TrainProblem): TrainStage => (Math.min(3, p.done.length + 1) as TrainStage);

const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export default function TrainRoom({ first, knightUrl, userId }: { first: Train; knightUrl?: string; userId: string }) {
  const router = useRouter();
  const [train, setTrain] = useState(first);
  const [pick, setPick] = useState(() => (first.problems.find((p) => p.done.length < 3) ?? first.problems[0])?.id ?? "");
  const p = train.problems.find((x) => x.id === pick);
  const [stage, setStage] = useState<TrainStage>(() => (p ? openStage(p) : 1));
  const [blanks, setBlanks] = useState<Record<string, string[]>>({});
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [output, setOutput] = useState<Run | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [capped, setCapped] = useState(false);
  const [cheer, setCheer] = useState(0); // 정답 고양이(GAME-117). 맞힐 때마다 새 값으로 다시 튀어나온다
  const endCheer = useCallback(() => setCheer(0), []);
  const py = usePython();
  const key = `${pick}:${stage}`;
  // GAME-118 (2026-12-07 사용자 「이미 푼건 내가 제출했던 답안을 그대로 유지해주면 좋겠는데」).
  // 서버 렌더와 첫 hydration은 기본값으로 맞추고, 브라우저에서만 회원별 답안을 읽는다. 복원 자체로는 저장하지 않는다.
  const ready = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  const storageKey = trainAnswerKey(userId, pick, stage);
  const full = train.today >= train.cap;

  const { boot } = py;
  useEffect(() => { if (stage > 1) boot(); }, [stage, boot]);

  const choose = (id: string, s?: TrainStage) => {
    const next = train.problems.find((x) => x.id === id);
    if (!next) return;
    setPick(id); setStage(s ?? openStage(next)); setOutput(null); setNote(null); setWrong([]);
  };
  const goStage = (s: TrainStage) => { setStage(s); setOutput(null); setNote(null); setWrong([]); };

  const starter = p ? (stage === 2 ? p.lineCode : p.starter) : "";
  const emptyBlanks = Array.from({ length: p?.blankCount ?? 0 }, () => "");
  const code = codes[key] ?? (ready && stage > 1 ? readTrainAnswer(storageKey, starter) as string : starter);
  const myBlanks = blanks[pick] ?? (ready && stage === 1 ? readTrainAnswer(storageKey, emptyBlanks) as string[] : emptyBlanks);
  const editCode = (value: string) => {
    setCodes((c) => ({ ...c, [key]: value }));
    saveTrainAnswer(storageKey, 'draft', value);
  };
  const resetAnswer = () => {
    if (!confirm("작성 중인 내용을 지우고 처음으로 되돌릴까요? 맞혔던 답안은 보관해요.")) return;
    clearTrainDraft(storageKey);
    if (stage === 1) setBlanks((b) => ({ ...b, [pick]: emptyBlanks }));
    else setCodes((c) => ({ ...c, [key]: starter }));
    setOutput(null); setNote(null); setWrong([]);
  };

  /** 맞힌 뒤: 진도·오늘 발자국을 고치고 알린다 */
  const after = useCallback((r: TrainResult) => {
    setTrain((t) => ({
      ...t, today: r.today, cap: r.cap, bonus: r.bonus,
      problems: t.problems.map((x) => (x.id !== pick ? x : !doneOf(x, stage) ? { ...x, done: [...x.done, { stage, revealed: false, owed: r.gained === 0 }] }
        : r.gained > 0 ? { ...x, done: x.done.map((d) => (d.stage === stage ? { ...d, owed: false } : d)) } : x)),
    }));
    setCheer(Date.now());
    if (r.gained > 0) footprintsChanged();
    if (r.today >= r.cap && train.today < train.cap) setCapped(true);
    setNote({ good: true, text: r.gained > 0 ? `정답! 발자국 🐾 ${r.gained}개를 받았어요.` : r.already ? "정답! (이미 푼 단계라 발자국은 없어요)" : "정답! 오늘 발자국 한도(1000)를 다 채웠어요. 이 단계는 다른 날 다시 맞히면 받아요." });
  }, [pick, stage, train.today, train.cap]);

  const submitBlanks = async () => {
    if (!p || busy) return;
    if (myBlanks.some((b) => !b.trim())) { setNote({ good: false, text: "빈칸을 모두 채워 주세요." }); return; }
    setBusy(true); setNote(null);
    try {
      const { result } = await post<{ result: TrainResult }>({ do: "submit", problem: pick, stage: 1, answer: myBlanks });
      setWrong(result.wrong);
      if (result.correct) { saveTrainAnswer(storageKey, 'correct', myBlanks); after(result); }
      else setNote({ good: false, text: `${result.wrong.map((n) => `${n}번`).join(", ")} 빈칸이 달라요. 다시 생각해 볼까요?` });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const runCode = async (grade: boolean) => {
    if (!p || busy) return;
    setBusy(true); setNote(null); setOutput(null);
    const r = await py.run(code);
    setOutput(r);
    if (grade) {
      if (!r.ok) setNote({ good: false, text: "코드에 오류가 있어요. 위 「실행 결과」의 오류를 보고 고쳐 보세요." });
      else {
        try {
          // 코드 검사(GAME-156, 2026-12-11 사용자 「sep이 포함되어있는지 … 체크해서 그에 맞는 안내문구」 → 「오답 처리」): 배운 문법을 안 썼으면 출력이 맞아도 오답
          const missed = p.checks?.length ? await py.check(code, p.checks) : [];
          if (missed?.length) { setNote({ good: false, text: checkNote(missed, sameOut(r.out, p.expected)) }); setBusy(false); return; }
          const { result } = await post<{ result: TrainResult }>({ do: "submit", problem: pick, stage, answer: { output: r.out.slice(0, 3000) } });
          if (result.correct) { saveTrainAnswer(storageKey, 'correct', code); after(result); }
          else setNote({ good: false, text: "출력이 예시와 달라요. 실행 결과와 출력 예시를 비교해 보세요." });
        } catch (e) { setNote({ good: false, text: (e as Error).message }); }
      }
    }
    setBusy(false);
  };

  const reveal = async () => {
    if (!p || busy) return;
    if (!confirm("정답을 볼까요? 이 단계는 발자국 없이 넘어가요.")) return;
    setBusy(true);
    try {
      const { reveal: a } = await post<{ reveal: TrainAnswer }>({ do: "reveal", problem: pick, stage });
      if ("blanks" in a) setBlanks((b) => ({ ...b, [pick]: a.blanks }));
      else if ("line" in a) setNote({ good: true, text: `정답 한 줄: ${a.line}` });
      else setCodes((c) => ({ ...c, [key]: a.code }));
      setTrain((t) => ({ ...t, problems: t.problems.map((x) => (x.id === pick && !doneOf(x, stage) ? { ...x, done: [...x.done, { stage, revealed: true }] } : x)) }));
      if (!("line" in a)) setNote({ good: true, text: "정답을 채워 두었어요. 읽어 보고 다음 단계로 넘어가 보세요." });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const solvedCount = useMemo(() => train.problems.filter((x) => x.done.length === 3).length, [train.problems]);
  const chapters = useMemo(() => {
    const out: { name: string; items: TrainProblem[] }[] = [];
    for (const x of train.problems) {
      const name = x.chapter || "훈련 문제";
      if (out.at(-1)?.name !== name) out.push({ name, items: [] });
      out.at(-1)!.items.push(x);
    }
    return out;
  }, [train.problems]);
  if (!p) return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute">아직 훈련 문제가 없어요.</main>;
  const mine = doneOf(p, stage);
  const reward = TRAIN_STAGES[stage - 1].reward * (train.bonus ? 2 : 1);
  const nextProblem = train.problems[train.problems.findIndex((x) => x.id === pick) + 1];

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <TrainCheer show={cheer} knightUrl={knightUrl} text={stage === 3 ? "훈련 완료! 🎉" : "훈련 성공!"} onDone={endCheer} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          {/* 마을에서 새 탭으로 열었으면(2026-12-04 사용자 「마을 탭 그대로 유지하고 새 탭에서」) 이 탭만 닫는다. 닫히지 않으면 마을로 간다 */}
          <Link href="/space" className="text-sm text-mute hover:text-mocha" onClick={(e) => { if (new URLSearchParams(window.location.search).get("tab") !== "1") return; e.preventDefault(); window.close(); setTimeout(() => router.push("/space"), 300); }}>← 훈련 끝내기(마을로)</Link>
          <h1 className="mt-1 text-2xl font-bold">🗡️ 훈련장 · 파이썬 훈련</h1>
          <p className="mt-1 text-sm text-ink-soft">빈칸 채우기 → 한 줄 쓰기 → 코드 전부 쓰기. 앞 단계를 풀면 다음 단계가 열려요.</p>
        </div>
        <div className="rounded-2xl border border-line bg-cream px-4 py-2 text-sm">
          <p title="마을 전체에서 하루에 받을 수 있는 발자국은 1000개예요">오늘 받은 발자국 <b className="tabular-nums">🐾 {train.today} / {train.cap}</b></p>
          <p className="text-xs text-mute">{train.bonus ? "대표 캐릭터가 중세 왕국 캐릭터라 발자국 2배 적용 중" : "대표 캐릭터가 중세 왕국 캐릭터면 발자국 2배"} · 끝까지 푼 문제 {solvedCount}/{train.problems.length}</p>
        </div>
      </div>

      {/* 집중 타이머(GAME-155) — 마을 집중과 같은 기록 */}
      <FocusBar />

      {capped && (
        <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-[#eef6e8] px-4 py-3 text-sm font-semibold">
          <span>오늘 받을 수 있는 발자국 1000개를 다 채웠어요! 계속 풀어도 실력은 쌓여요 💪</span>
          <button type="button" className="text-xs text-mute hover:text-ink" onClick={() => setCapped(false)}>닫기</button>
        </div>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[240px_1fr]">
        <nav aria-label="훈련 문제" className="max-h-[70dvh] overflow-auto rounded-2xl border border-line bg-paper p-2">
          {/* 목차는 파이썬 커리큘럼 장으로 묶는다(2026-12-04 사용자 「목차를 파이썬 커리큘럼대로」). 고른 문제가 있는 장만 펼친다 */}
          {chapters.map((c) => (
            <details key={c.name} open={c.items.some((x) => x.id === pick) || undefined} className="group mb-1">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-bold hover:bg-cream">
                <span className="truncate">{c.name}</span>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-mute">{c.items.filter((x) => x.done.length === 3).length}/{c.items.length}</span>
              </summary>
              <ol className="space-y-1 pb-1 pl-2">
                {c.items.map((x, i) => (
                  <li key={x.id}>
                    <button type="button" aria-current={x.id === pick} onClick={() => choose(x.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm ${x.id === pick ? "bg-mocha-tint font-bold" : "hover:bg-cream"}`}>
                      <span className="truncate">{i + 1}. {x.title}</span>
                      <span aria-label={`${x.done.length}단계까지 풀었어요`} className="flex shrink-0 gap-0.5">
                        {([1, 2, 3] as TrainStage[]).map((s) => { const d = doneOf(x, s); return <i key={s} className={`block h-2 w-2 rounded-full ${d ? (d.revealed ? "bg-line-strong" : "bg-tendril") : "bg-gardenia"}`} />; })}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </nav>

        <section className="rounded-2xl border border-line bg-paper p-5">
          {p.chapter && <p className="text-xs font-bold text-mocha-deep">{p.chapter}</p>}
          <h2 className="text-xl font-bold">{p.title}</h2>
          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{p.story}</p>

          <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="단계">
            {TRAIN_STAGES.map((s) => {
              const locked = s.stage > openStage(p) && !doneOf(p, s.stage as TrainStage);
              const d = doneOf(p, s.stage as TrainStage);
              return (
                <button key={s.stage} type="button" role="tab" aria-selected={stage === s.stage} disabled={locked} onClick={() => goStage(s.stage as TrainStage)}
                  className={`rounded-full px-3 py-1.5 text-sm font-semibold ${stage === s.stage ? "bg-ink text-white" : "bg-cream text-ink"} disabled:opacity-40`}>
                  {locked ? "🔒" : d ? (d.revealed ? "👁" : "✓") : `${s.stage}`} {s.name}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-mute">
            {mine ? (mine.revealed ? "정답을 본 단계예요. 다시 풀어 봐도 발자국은 없어요." : mine.owed ? (full ? "하루 한도에 막혀 못 받은 단계예요. 다른 날 다시 맞히면 받아요." : `하루 한도에 막혔던 단계예요. 다시 맞히면 🐾 ${Math.min(reward, train.cap - train.today)}개`) : "이미 푼 단계예요. 다시 풀어 봐도 발자국은 없어요.")
              : full ? "오늘 발자국 한도(1000) 끝 · 연습 중 (발자국 없이 계속 풀 수 있어요)" : `맞히면 🐾 ${Math.min(reward, train.cap - train.today)}개`}
          </p>

          {stage === 1 ? (
            <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 font-mono text-sm leading-8 text-[#f5efe8]">
              {splitBlanks(p.blankCode).map((part, i) => typeof part === "string" ? <span key={i}>{part}</span> : (
                <input key={i} aria-label={`${part}번 빈칸`} value={myBlanks[part - 1] ?? ""} spellCheck={false} autoCapitalize="off" autoComplete="off"
                  onChange={(e) => { const v = [...myBlanks]; v[part - 1] = e.target.value; setBlanks((b) => ({ ...b, [pick]: v })); saveTrainAnswer(storageKey, 'draft', v); setWrong((w) => w.filter((n) => n !== part)); }}
                  onKeyDown={(e) => { if (e.key === "Enter") void submitBlanks(); }}
                  placeholder={String(part)} size={Math.max(4, (myBlanks[part - 1] ?? "").length + 1)}
                  className={`mx-0.5 rounded-md border-2 bg-[#3a332e] px-1.5 py-0.5 text-center font-mono text-[#ffe9a8] outline-none focus:border-mocha ${wrong.includes(part) ? "border-[#e0392b]" : "border-[#6b5d52]"}`} />
              ))}
            </pre>
          ) : (
            <textarea aria-label={stage === 2 ? "✏️ 표시한 줄을 채워 코드 완성하기" : "코드 전부 쓰기"} value={code} spellCheck={false} autoCapitalize="off" autoComplete="off"
              rows={Math.max(8, code.split("\n").length + 2)}
              onChange={(e) => editCode(e.target.value)}
              onKeyDown={(e) => {
                // Tab은 칸을 벗어나지 않고 띄어쓰기 네 칸
                if (e.key !== "Tab" || e.shiftKey) return;
                e.preventDefault();
                const t = e.currentTarget, s = t.selectionStart, v = t.value.slice(0, s) + "    " + t.value.slice(t.selectionEnd);
                editCode(v);
                requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; });
              }}
              className="mt-4 w-full rounded-xl border-0 bg-ink p-4 font-mono text-sm leading-6 text-[#f5efe8] outline-none focus:ring-2 focus:ring-mocha" />
          )}

          <button type="button" disabled={busy || !ready} onClick={resetAnswer} className="mt-2 text-xs text-mute underline hover:text-ink disabled:opacity-50">처음 코드로 되돌리기</button>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold text-mute">출력 예시</p>
              <pre className="mt-1 min-h-12 overflow-x-auto rounded-xl bg-cream p-3 font-mono text-sm">{p.expected}</pre>
            </div>
            {stage > 1 && (
              <div>
                <p className="text-xs font-bold text-mute">실행 결과</p>
                <pre aria-live="polite" className={`mt-1 min-h-12 overflow-x-auto whitespace-pre-wrap rounded-xl p-3 font-mono text-sm ${output && !output.ok ? "bg-[#fdecea] text-[#b3261e]" : "bg-cream"}`}>
                  {output ? (output.out + (output.error ? (output.out ? "\n" : "") + output.error : "")) || "(출력 없음)" : py.state === "loading" ? "파이썬을 준비하는 중… (처음 한 번만 조금 걸려요)" : py.state === "error" ? "파이썬을 불러오지 못했어요. 새로고침해 보세요." : "▶ 실행을 눌러 보세요"}
                </pre>
              </div>
            )}
          </div>

          {note && <p role="status" className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold ${note.good ? "bg-[#eef6e8]" : "bg-[#fdecea] text-[#b3261e]"}`}>{note.text}</p>}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {stage === 1 ? (
              <button type="button" disabled={busy} onClick={() => void submitBlanks()} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">채점하기</button>
            ) : (
              <>
                <button type="button" disabled={busy || py.state === "error"} onClick={() => void runCode(false)} className="rounded-full bg-cream px-5 py-2 text-sm font-bold disabled:opacity-50">▶ 실행만</button>
                <button type="button" disabled={busy || py.state === "error"} onClick={() => void runCode(true)} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? "실행하는 중…" : "실행하고 채점하기"}</button>
              </>
            )}
            {!mine && <button type="button" disabled={busy} onClick={() => void reveal()} className="rounded-full px-4 py-2 text-sm text-mute hover:text-ink">정답 보기</button>}
            {mine && stage < 3 && <button type="button" onClick={() => goStage((stage + 1) as TrainStage)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 단계 →</button>}
            {mine && stage === 3 && nextProblem && <button type="button" onClick={() => choose(nextProblem.id, 1)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 문제 →</button>}
          </div>
          {stage > 1 && <p className="mt-3 text-xs text-mute">코드는 이 브라우저 안에서만 실행돼요. 채점할 때는 실행 결과(출력)만 보내요.</p>}
        </section>
      </div>
    </main>
  );
}
