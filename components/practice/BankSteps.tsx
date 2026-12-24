"use client";

// 문제은행 3단계 문제(PRAC-09, 2026-12-14 사용자 카드 「파이썬만 먼저」). 파이썬 기초(PracticeSolver)와 같은 빈칸 → 한 줄 → 전체.
// 1단계 빈칸은 서버가 글자로 채점하고, 2·3단계는 이 브라우저에서 파이썬을 돌린 출력을 서버가 정답 출력과 비교한다.
// 판다스 등 패키지는 코드가 불러올 때 처음 한 번만 받고, 빅분기 연습 데이터는 data/ 폴더에 넣어 준다(로그인 회원만 받는 경로).
// 진도는 이 브라우저(localStorage)에 두고, 맞히면 서버가 DB에 남기며 발자국을 준다(PRAC-11, BankFootprints.tsx).

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import GuideMarkdown from "@/components/lecture/GuideMarkdown";
import { ConceptBox, HelpBox, QuestionBox, StoryBox } from "./ProblemSections";
import { usePracticeCheer } from "./PracticeCheer";
import { usePython, type PythonRun } from "@/components/space/usePython";
import { clearTrainDraft, readTrainAnswer, saveTrainAnswer, trainAnswerKey } from "@/lib/space/trainAnswers";
import { splitBlanks, TRAIN_STAGES } from "@/lib/space/trainRules";
import { footprintsChanged } from "@/lib/footprints/changed";
import { gainedText, rewardText, RewardBox, type Fp, type FpResult } from "./BankFootprints";
import KindSticker from "./KindSticker";
import { earnAfter, type StageEarn } from "@/lib/practice/reward";
import type { PracticeStage } from "@/lib/practice/categories";
import { markPracticeStage, usePracticeProgress } from "@/lib/practice/progress";
import { markBank, setBankLast } from "@/lib/practice/bankProgress";
import { bankPath, type BankItem, type BankSteps as Steps } from "@/lib/practice/tree";

type Reveal = { blanks: string[] } | { line: string } | { code: string };
type Near = { id: string; title: string } | undefined;
interface Props { item: BankItem & { steps: Steps }; subjectName: string; userId: string; prev: Near; next: Near; footprints?: Fp | null; earn?: StageEarn }

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/practice/bank", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => null) : null;
  if (!r?.ok || !d) throw new Error((d as { message?: string } | null)?.message ?? "채점 서버에 닿지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

export default function BankSteps({ item, subjectName, userId, prev, next, footprints, earn: firstEarn }: Props) {
  const [fp, setFp] = useState<Fp | null>(footprints ?? null);
  const [earn, setEarn] = useState<StageEarn>(firstEarn ?? {});
  const p = item.steps;
  const heavy = p.files.length > 0 || /\bimport\s+(pandas|numpy|sklearn|scipy|statsmodels|matplotlib|requests)|\bfrom\s+(pandas|numpy|sklearn|scipy|statsmodels)\b/.test(p.starter + p.lineCode);
  const done = usePracticeProgress(userId)[item.id] ?? [];
  const doneOf = (s: PracticeStage) => done.find((d) => d.stage === s);
  const openStage = Math.min(3, done.length + 1) as PracticeStage;
  const [picked, setPicked] = useState<PracticeStage | null>(null);
  const stage = picked ?? openStage;
  useEffect(() => { setBankLast(userId, item.subject, item.id); }, [userId, item.subject, item.id]);
  const [blanks, setBlanks] = useState<string[] | null>(null);
  const [codes, setCodes] = useState<Record<number, string>>({});
  const [output, setOutput] = useState<PythonRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const cheer = usePracticeCheer(); // 정답 치즈 기사(PRAC-27, 오솔길 공통)
  const py = usePython();
  const ready = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  const storageKey = trainAnswerKey(userId, item.id, stage);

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
    setPicked(stage);
    markPracticeStage(userId, item.id, stage, revealed);
    if (stage === 3 && !revealed) markBank(userId, item.id, true);
  };
  const passed = (value: string | string[], got?: FpResult | null) => {
    saveTrainAnswer(storageKey, "correct", value);
    record(false);
    cheer(stage === 3 ? "문제 완료!" : "정답!");
    if (got) { setFp({ today: got.today, cap: got.cap, bonus: got.bonus }); if (got.gained > 0) footprintsChanged(); }
    if (got) setEarn((e) => earnAfter(e, stage, { correct: true, gained: got.gained, already: got.already }));
    const fpText = gainedText(got);
    setNote({ good: true, text: fpText ? `정답! ${fpText}` : stage === 3 ? "정답! 이 문제를 끝까지 풀었어요." : "정답! 다음 단계로 넘어가 보세요." });
  };

  const submitBlanks = async () => {
    if (busy) return;
    if (myBlanks.some((b) => !b.trim())) { setNote({ good: false, text: "빈칸을 모두 채워 주세요." }); return; }
    setBusy(true); setNote(null);
    try {
      const { result } = await post<{ result: { correct: boolean; wrong: number[]; fp?: FpResult | null } }>({ do: "submit", problem: item.id, stage: 1, answer: myBlanks });
      setWrong(result.wrong);
      if (result.correct) passed(myBlanks, result.fp);
      else setNote({ good: false, text: `${result.wrong.map((n) => `${n}번`).join(", ")} 빈칸이 달라요. 다시 생각해 볼까요?` });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const runCode = async (check: boolean) => {
    if (busy) return;
    setBusy(true); setNote(null); setOutput(null);
    const r = await py.run(code, { files: p.files, limit: heavy ? 40000 : undefined });
    setOutput(r);
    if (check) {
      if (!r.ok) setNote({ good: false, text: "코드에 오류가 있어요. 아래 오류를 보고 고쳐 보세요." });
      else {
        try {
          const { result } = await post<{ result: { correct: boolean; fp?: FpResult | null } }>({ do: "submit", problem: item.id, stage, answer: { output: r.out.slice(0, 15000) } });
          if (result.correct) passed(code, result.fp);
          else setNote({ good: false, text: "출력이 예시와 달라요. 실행 결과와 출력 예시를 비교해 보세요." });
        } catch (e) { setNote({ good: false, text: (e as Error).message }); }
      }
    }
    setBusy(false);
  };

  const reveal = async () => {
    if (busy) return;
    if (!confirm("정답을 볼까요? 이 단계는 「정답 봄」으로 표시돼요.")) return;
    setBusy(true);
    try {
      const { reveal: a } = await post<{ reveal: Reveal }>({ do: "reveal", problem: item.id, stage });
      if ("blanks" in a) setBlanks(a.blanks);
      else if ("line" in a) setNote({ good: true, text: `정답 줄: ${a.line}` });
      else setCodes((c) => ({ ...c, [stage]: a.code }));
      record(true);
      setEarn((e) => earnAfter(e, stage, "reveal"));
      if (!("line" in a)) setNote({ good: true, text: "정답을 채워 두었어요. 읽어 보고 다음 단계로 넘어가 보세요." });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const mine = doneOf(stage);
  const waiting = py.state === "loading" ? "파이썬을 준비하는 중… (처음 한 번만 조금 걸려요)"
    : py.state === "packages" ? "패키지와 연습 데이터를 불러오는 중… (처음 한 번만, 판다스는 10~20초쯤 걸려요)"
    : py.state === "error" ? "파이썬을 불러오지 못했어요. 새로고침해 보세요." : "▶ 실행을 눌러 보세요";

  return (
    <main className="min-w-0 py-2">
      <p className="eyebrow text-mocha-deep">{item.level ? `난이도 ${item.level}/5 · ` : ""}출처 {item.origin}<span className="sr-only"> · {subjectName} · {item.unit}</span></p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
        <h1 className="min-w-0 flex-1 text-xl font-bold sm:text-2xl"><span className="mr-2 inline-block align-middle leading-none"><KindSticker kind="steps" big /></span>{item.title}</h1>
        <RewardBox kind="steps" earn={earn} fp={fp} />
      </div>
      {p.note && <p className="mt-2 rounded-xl bg-cream px-4 py-2 text-xs text-ink-soft">{p.note}</p>}
      {item.sections
        ? <><StoryBox s={item.sections} /><ConceptBox s={item.sections} /><QuestionBox s={item.sections} /><HelpBox s={item.sections} /></>
        : item.problem && <section className="mt-4 rounded-2xl border border-line bg-paper p-5"><GuideMarkdown source={item.problem} /></section>}

      <section className="mt-4 rounded-2xl border border-line bg-paper p-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="단계">
          {TRAIN_STAGES.map((s) => {
            const n = s.stage as PracticeStage;
            const d = doneOf(n);
            const locked = n > openStage && !d;
            return (
              <button key={n} type="button" role="tab" aria-selected={stage === n} disabled={locked} onClick={() => goStage(n)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ${stage === n ? "bg-ink text-white" : "bg-cream text-ink"} disabled:opacity-40`}>
                {locked ? "잠김 ·" : d ? (d.revealed ? "정답 봄 ·" : "완료 ·") : `${n}`} {s.name}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-mute">
          {mine ? (mine.revealed ? "정답을 본 단계예요. 다시 풀어 볼 수 있어요." : "이미 푼 단계예요. 다시 풀어 봐도 돼요.") : rewardText(fp, TRAIN_STAGES[stage - 1].reward) ?? "앞 단계를 풀면 다음 단계가 열려요."}
        </p>

        {stage === 1 ? (
          <pre className="mt-4 overflow-x-auto rounded-xl bg-ink p-4 font-mono text-sm leading-8 text-[#f5efe8]">
            {splitBlanks(p.blankCode).map((part, i) => typeof part === "string" ? <span key={i}>{part}</span> : (
              <input key={i} aria-label={`${part}번 빈칸`} value={myBlanks[part - 1] ?? ""} spellCheck={false} autoCapitalize="off" autoComplete="off"
                onChange={(e) => { const v = [...myBlanks]; v[part - 1] = e.target.value; setBlanks(v); saveTrainAnswer(storageKey, "draft", v); setWrong((w) => w.filter((n) => n !== part)); }}
                onKeyDown={(e) => { if (e.key === "Enter") void submitBlanks(); }}
                placeholder={"①②③④⑤⑥⑦⑧⑨⑩"[part - 1] ?? String(part)} size={Math.max(4, (myBlanks[part - 1] ?? "").length + 1)}
                className={`mx-0.5 rounded-md border-2 bg-[#3a332e] px-1.5 py-0.5 text-center font-mono text-[#ffe9a8] outline-none focus:border-mocha ${wrong.includes(part) ? "border-[#e0392b]" : "border-[#6b5d52]"}`} />
            ))}
          </pre>
        ) : (
          <textarea aria-label={stage === 2 ? "표시한 줄을 채워 코드 완성하기" : "코드 전부 쓰기"} value={code} spellCheck={false} autoCapitalize="off" autoComplete="off"
            rows={Math.max(8, code.split("\n").length + 2)}
            onChange={(e) => editCode(e.target.value)}
            onKeyDown={(e) => {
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
          <div className="min-w-0">
            <p className="text-xs font-bold text-mute">출력 예시</p>
            <pre className="mt-1 min-h-12 max-h-96 overflow-auto rounded-xl bg-cream p-3 font-mono text-sm">{p.expected}</pre>
          </div>
          {stage > 1 && (
            <div className="min-w-0">
              <p className="text-xs font-bold text-mute">실행 결과</p>
              <pre aria-live="polite" className={`mt-1 min-h-12 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl p-3 font-mono text-sm ${output && !output.ok ? "bg-[#fdecea] text-[#b3261e]" : "bg-cream"}`}>
                {output ? (output.out + (output.error ? (output.out ? "\n" : "") + output.error : "")) || "(출력 없음)" : waiting}
              </pre>
            </div>
          )}
        </div>

        {note && <p role="status" className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold ${note.good ? "bg-[#eef6e8]" : "bg-[#fdecea] text-[#b3261e]"}`}>{note.text}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {stage === 1 ? (
            <button type="button" disabled={busy} onClick={() => void submitBlanks()} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? "채점하는 중…" : "채점하기"}</button>
          ) : (
            <>
              <button type="button" disabled={busy || py.state === "error"} onClick={() => void runCode(false)} className="rounded-full bg-cream px-5 py-2 text-sm font-bold disabled:opacity-50">▶ 실행만</button>
              <button type="button" disabled={busy || py.state === "error"} onClick={() => void runCode(true)} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? (py.state === "ready" ? "실행하는 중…" : "파이썬 준비 중…") : "실행하고 채점하기"}</button>
            </>
          )}
          {!mine && <button type="button" disabled={busy} onClick={() => void reveal()} className="rounded-full px-4 py-2 text-sm text-mute hover:text-ink">정답 보기</button>}
          {mine && stage < 3 && <button type="button" onClick={() => goStage((stage + 1) as PracticeStage)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 단계 →</button>}
          {mine && stage === 3 && next && <Link href={bankPath(item.subject, next.id)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 문제 →</Link>}
        </div>
        {stage > 1 && <p className="mt-3 text-xs text-mute">코드는 이 브라우저 안에서만 실행돼요. 채점할 때는 실행 결과(출력)만 보내요.</p>}
      </section>

      <nav aria-label="앞뒤 문제" className="mt-4 flex justify-between gap-3 text-sm">
        {prev ? <Link href={bankPath(item.subject, prev.id)} className="min-w-0 truncate text-mute hover:text-mocha">← {prev.title}</Link> : <span />}
        {next ? <Link href={bankPath(item.subject, next.id)} className="min-w-0 truncate text-right text-mute hover:text-mocha">{next.title} →</Link> : <span />}
      </nav>
    </main>
  );
}
