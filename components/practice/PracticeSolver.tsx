"use client";

// 문제 풀이 탭(PRAC-01, 2026-12-13) — 문제 하나를 훈련장과 같은 3단계로 푼다(components/space/TrainRoom.tsx 화면·실행기 재사용).
// 사용자 「지금 파이썬 훈련소처럼 빈칸 채우기 → 한 문장 채우기 → 전체 문장 채우기 형태로 다 묶어주는 게 좋을 것 같아」
// 훈련장 문제는 /api/practice(DB 채점·발자국·진도), 자료실 문제는 /api/practice(서버 채점 → 맞히면 DB가 다시 채점해 발자국, PRAC-11. 진도는 이 브라우저 + 계정).
// 1단계 빈칸은 서버가 글자로 채점하고, 2·3단계는 이 브라우저에서 파이썬을 돌린 출력을 서버가 정답 출력과 비교한다.

import Link from "next/link";
import PracticeCrumbs from "@/components/practice/PracticeCrumbs";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { clearTrainDraft, readTrainAnswer, saveTrainAnswer, trainAnswerKey } from "@/lib/space/trainAnswers";
import { footprintsChanged } from "@/lib/footprints/changed";
import { RewardLine } from "./BankFootprints";
import { earnAfter, type StageEarn } from "@/lib/practice/reward";
import { splitBlanks, TRAIN_STAGES } from "@/lib/space/trainRules";
import type { TrainResult } from "@/lib/space/train";
import { practiceCategory, practicePath, type PracticeItem, type PracticeStage, type StageDone } from "@/lib/practice/categories";
import { markPracticeStage, noteTrainStage, rememberPractice, usePracticeProgress } from "@/lib/practice/progress";
import TrainCheer from "@/components/space/TrainCheer";
import { usePython, type PythonRun } from "@/components/space/usePython";

type Reveal = { blanks: string[] } | { line: string } | { code: string };
type Grade = { correct: boolean; wrong: number[]; train?: TrainResult };
type Footprints = { today: number; cap: number; bonus: boolean };

async function post<T>(url: string, body: object): Promise<T> {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw new Error(d?.message ?? "채점 서버에 닿지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

interface Props {
  item: PracticeItem;
  userId: string;
  /** 훈련장 문제의 DB 진도(자료실 문제는 비어 있고 브라우저 진도를 쓴다) */
  trainDone: StageDone[];
  footprints: Footprints | null;
  /** 단계마다 발자국 상태(PRAC-18, lib/practice/reward.ts) */
  earn?: StageEarn;
  knightUrl?: string;
  prev?: { id: string; title: string };
  next?: { id: string; title: string };
}

export default function PracticeSolver({ item: p, userId, trainDone, footprints: firstFootprints, earn: firstEarn, knightUrl, prev, next }: Props) {
  const [earn, setEarn] = useState<StageEarn>(firstEarn ?? {});
  const isTrain = p.source === "train";
  const local = usePracticeProgress(userId);
  const [trainProgress, setTrainProgress] = useState<StageDone[]>(trainDone);
  const done = isTrain ? trainProgress : (local[p.id] ?? []);
  const doneOf = (s: PracticeStage) => done.find((d) => d.stage === s);
  const openStage = (Math.min(3, done.length + 1) as PracticeStage);
  // 고르기 전에는 「아직 안 푼 첫 단계」. 자료실 진도는 브라우저에서 읽히므로 처음 그린 뒤에 정해진다
  const [picked, setPicked] = useState<PracticeStage | null>(null);
  const stage = picked ?? openStage;
  const [fp, setFp] = useState(firstFootprints);
  // 카테고리를 다시 누르면 여기서 이어서 풀도록 마지막으로 연 문제를 적어 둔다
  useEffect(() => { rememberPractice(userId, p.category, p.id); }, [userId, p.category, p.id]);
  const [blanks, setBlanks] = useState<string[] | null>(null);
  const [codes, setCodes] = useState<Record<number, string>>({});
  const [output, setOutput] = useState<PythonRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [cheer, setCheer] = useState(0);
  const endCheer = useCallback(() => setCheer(0), []);
  const py = usePython();
  const ready = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  // 답안·초안은 훈련장과 같은 칸에 둔다(같은 문제를 마을 훈련장에서 열어도 이어진다)
  const storageKey = trainAnswerKey(userId, p.id, stage);

  const { boot } = py;
  useEffect(() => { if (stage > 1) boot(); }, [stage, boot]);

  const starter = stage === 2 ? p.lineCode : p.starter;
  const emptyBlanks = Array.from({ length: p.blankCount }, () => "");
  const code = codes[stage] ?? (ready && stage > 1 ? readTrainAnswer(storageKey, starter) as string : starter);
  const myBlanks = blanks ?? (ready && stage === 1 ? readTrainAnswer(storageKey, emptyBlanks) as string[] : emptyBlanks);
  const goStage = (s: PracticeStage) => { setPicked(s); setOutput(null); setNote(null); setWrong([]); };
  const editCode = (value: string) => { setCodes((c) => ({ ...c, [stage]: value })); saveTrainAnswer(storageKey, "draft", value); };
  const resetAnswer = () => {
    if (!confirm("작성 중인 내용을 지우고 처음으로 되돌릴까요? 맞혔던 답안은 보관해요.")) return;
    clearTrainDraft(storageKey);
    if (stage === 1) setBlanks(emptyBlanks); else setCodes((c) => ({ ...c, [stage]: starter }));
    setOutput(null); setNote(null); setWrong([]);
  };

  const record = (revealed: boolean) => {
    setPicked(stage); // 맞힌 단계 화면에 머문다(다음 단계는 버튼으로)
    if (isTrain) { setTrainProgress((d) => (d.some((x) => x.stage === stage) ? d : [...d, { stage, revealed }])); noteTrainStage(p.id, stage, revealed); }
    else markPracticeStage(userId, p.id, stage, revealed);
  };

  /** 채점 요청. 훈련장 문제는 발자국도 같이 온다 */
  const grade = async (answer: string[] | { output: string }): Promise<Grade> => {
    if (isTrain) {
      const { result } = await post<{ result: TrainResult }>("/api/practice", { do: "submit", problem: p.id, stage, answer });
      return { correct: result.correct, wrong: result.wrong, train: result };
    }
    // 자료실 문제도 맞히면 발자국(PRAC-11). fp가 훈련장 결과와 같은 모양(gained·already·today·cap·bonus)이다
    const { result } = await post<{ result: { correct: boolean; wrong: number[]; fp?: TrainResult | null } }>("/api/practice", { do: "submit", problem: p.id, stage, answer });
    return { correct: result.correct, wrong: result.wrong, train: result.fp ?? undefined };
  };

  const passed = (g: Grade, value: string | string[]) => {
    saveTrainAnswer(storageKey, "correct", value);
    record(false);
    setCheer((n) => n + 1); // 맞힐 때마다 새 값으로 다시 튀어나온다
    const r = g.train;
    if (r) setEarn((e) => earnAfter(e, stage, { correct: true, gained: r.gained, already: r.already }));
    if (r && r.cap > 0) {
      setFp({ today: r.today, cap: r.cap, bonus: r.bonus });
      if (r.gained > 0) footprintsChanged();
      setNote({ good: true, text: r.gained > 0 ? `정답! 발자국 ${r.gained}개를 받았어요.` : r.already ? "정답! (이미 푼 단계라 발자국은 없어요)" : "정답! 오늘 발자국 한도를 다 채워서 이번엔 발자국이 없어요." });
    } else setNote({ good: true, text: stage === 3 ? "정답! 이 문제를 끝까지 풀었어요." : "정답! 다음 단계로 넘어가 보세요." });
  };

  const submitBlanks = async () => {
    if (busy) return;
    if (myBlanks.some((b) => !b.trim())) { setNote({ good: false, text: "빈칸을 모두 채워 주세요." }); return; }
    setBusy(true); setNote(null);
    try {
      const g = await grade(myBlanks);
      setWrong(g.wrong);
      if (g.correct) passed(g, myBlanks);
      else setNote({ good: false, text: `${g.wrong.map((n) => `${n}번`).join(", ")} 빈칸이 달라요. 다시 생각해 볼까요?` });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const runCode = async (check: boolean) => {
    if (busy) return;
    setBusy(true); setNote(null); setOutput(null);
    const r = await py.run(code);
    setOutput(r);
    if (check) {
      if (!r.ok) setNote({ good: false, text: "코드에 오류가 있어요. 아래 오류를 보고 고쳐 보세요." });
      else {
        try {
          const g = await grade({ output: r.out.slice(0, 3000) });
          if (g.correct) passed(g, code);
          else setNote({ good: false, text: "출력이 예시와 달라요. 실행 결과와 출력 예시를 비교해 보세요." });
        } catch (e) { setNote({ good: false, text: (e as Error).message }); }
      }
    }
    setBusy(false);
  };

  const reveal = async () => {
    if (busy) return;
    if (!confirm(isTrain && fp ? "정답을 볼까요? 이 단계는 발자국 없이 넘어가요." : "정답을 볼까요? 이 단계는 「정답 봄」으로 표시돼요.")) return;
    setBusy(true);
    try {
      const { reveal: a } = await post<{ reveal: Reveal }>("/api/practice", { do: "reveal", problem: p.id, stage });
      if ("blanks" in a) setBlanks(a.blanks);
      else if ("line" in a) setNote({ good: true, text: `정답 한 줄: ${a.line}` });
      else setCodes((c) => ({ ...c, [stage]: a.code }));
      record(true);
      setEarn((e) => earnAfter(e, stage, "reveal"));
      if (!("line" in a)) setNote({ good: true, text: "정답을 채워 두었어요. 읽어 보고 다음 단계로 넘어가 보세요." });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const mine = doneOf(stage);
  const reward = TRAIN_STAGES[stage - 1].reward * (fp?.bonus ? 2 : 1);
  const full = !!fp && fp.today >= fp.cap;

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6">
      <TrainCheer show={cheer} knightUrl={knightUrl} text={stage === 3 ? "문제 완료!" : "정답!"} onDone={endCheer} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PracticeCrumbs group="코딩" subject={{ name: "파이썬 기초", href: "/practice" }} unit={practiceCategory(p.category).name} />
        {fp && (isTrain || fp.cap > 0) && (
          <p className="rounded-full border border-line bg-cream px-3 py-1 text-xs" title="마을 전체에서 하루에 받을 수 있는 발자국이에요">
            오늘 받은 발자국 <b className="tabular-nums">{fp.today} / {fp.cap}</b>{fp.bonus ? " · 2배" : ""}
          </p>
        )}
      </div>

      <section className="mt-3 rounded-2xl border border-line bg-paper p-5">
        <p className="text-xs font-bold text-mocha-deep">{isTrain ? `훈련장${p.chapter ? ` · ${p.chapter}` : ""}` : fp ? "실습" : "실습 · 발자국 없음"}</p>
        <h1 className="mt-0.5 text-xl font-bold">{p.title}</h1>
        <RewardLine kind="steps" earn={earn} fp={fp} />
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">{p.story}</p>

        <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="단계">
          {TRAIN_STAGES.map((s) => {
            const n = s.stage as PracticeStage;
            const d = doneOf(n);
            const locked = n > openStage && !d;
            return (
              <button key={n} type="button" role="tab" aria-selected={stage === n} disabled={locked} onClick={() => goStage(n)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${stage === n ? "bg-ink text-white" : "bg-cream text-ink"} disabled:opacity-40`}>
                {locked ? "잠김 ·" : d ? (d.revealed ? "정답 봄 ·" : "✓") : `${n}`} {s.name}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-mute">
          {mine ? (mine.revealed ? "정답을 본 단계예요. 다시 풀어 볼 수 있어요." : "이미 푼 단계예요. 다시 풀어 봐도 돼요.")
            : !isTrain && fp && fp.cap <= 0 ? "마을 회원은 맞히면 발자국을 받아요."
            : fp ? (full ? "오늘 발자국 한도 끝 · 발자국 없이 계속 풀 수 있어요" : `맞히면 발자국 ${Math.min(reward, (fp?.cap ?? 0) - (fp?.today ?? 0))}개`)
            : "앞 단계를 풀면 다음 단계가 열려요."}
        </p>

        {stage === 1 ? (
          <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 font-mono text-sm leading-8 text-[#f5efe8]">
            {splitBlanks(p.blankCode).map((part, i) => typeof part === "string" ? <span key={i}>{part}</span> : (
              <input key={i} aria-label={`${part}번 빈칸`} value={myBlanks[part - 1] ?? ""} spellCheck={false} autoCapitalize="off" autoComplete="off"
                onChange={(e) => { const v = [...myBlanks]; v[part - 1] = e.target.value; setBlanks(v); saveTrainAnswer(storageKey, "draft", v); setWrong((w) => w.filter((n) => n !== part)); }}
                onKeyDown={(e) => { if (e.key === "Enter") void submitBlanks(); }}
                placeholder={String(part)} size={Math.max(4, (myBlanks[part - 1] ?? "").length + 1)}
                className={`mx-0.5 rounded-md border-2 bg-[#3a332e] px-1.5 py-0.5 text-center font-mono text-[#ffe9a8] outline-none focus:border-mocha ${wrong.includes(part) ? "border-[#e0392b]" : "border-[#6b5d52]"}`} />
            ))}
          </pre>
        ) : (
          <textarea aria-label={stage === 2 ? "표시한 줄을 채워 코드 완성하기" : "코드 전부 쓰기"} value={code} spellCheck={false} autoCapitalize="off" autoComplete="off"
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
          {mine && stage < 3 && <button type="button" onClick={() => goStage((stage + 1) as PracticeStage)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 단계 →</button>}
          {mine && stage === 3 && next && <Link href={practicePath(p.category, next.id)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 문제 →</Link>}
        </div>
        {stage > 1 && <p className="mt-3 text-xs text-mute">코드는 이 브라우저 안에서만 실행돼요. 채점할 때는 실행 결과(출력)만 보내요.</p>}
      </section>

      <nav aria-label="앞뒤 문제" className="mt-4 flex justify-between gap-3 text-sm">
        {prev ? <Link href={practicePath(p.category, prev.id)} className="min-w-0 truncate text-mute hover:text-mocha">← {prev.title}</Link> : <span />}
        {next ? <Link href={practicePath(p.category, next.id)} className="min-w-0 truncate text-right text-mute hover:text-mocha">{next.title} →</Link> : <span />}
      </nav>
    </main>
  );
}
