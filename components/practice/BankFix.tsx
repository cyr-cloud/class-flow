"use client";

// 코드 고치기 문제(PRAC-48, 2027-01-03): 코드가 미리 채워진 편집기에서 읽고 고치기, 깨진 것 고치기, 하나 덧붙이기.
// 3단계 문제(BankSteps)의 「전체 쓰기」와 같은 방식이다: 이 브라우저에서 파이썬을 돌린 출력을 서버가 정답 출력과 비교한다.
// 단계는 하나뿐이라 진도와 답안 임시 저장을 1단계 자리에 둔다. 정답 코드와 해설은 맞히거나 「정답 보기」를 눌러야 받는다.

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import GuideMarkdown from "@/components/lecture/GuideMarkdown";
import { usePracticeCheer } from "./PracticeCheer";
import { usePython, type PythonRun } from "@/components/space/usePython";
import { clearTrainDraft, readTrainAnswer, saveTrainAnswer, trainAnswerKey } from "@/lib/space/trainAnswers";
import { footprintsChanged } from "@/lib/footprints/changed";
import { gainedText, rewardText, RewardBox, type Fp, type FpResult } from "./BankFootprints";
import KindSticker from "./KindSticker";
import { earnAfter, WRITE_REWARD, type StageEarn } from "@/lib/practice/reward";
import { markBank, setBankLast, useBankProgress } from "@/lib/practice/bankProgress";
import { rememberPractice } from "@/lib/practice/progress";
import { FIX_MODES, isFixMode, type BankFix as Fix, type BankItem } from "@/lib/practice/tree";

type Near = { href: string; title: string } | undefined;
interface Props {
  item: BankItem & { fix: Fix }; subjectName: string; userId: string; prev: Near; next: Near; footprints?: Fp | null; earn?: StageEarn;
  /** 파이썬 기초 안에서 열렸을 때의 카테고리. 「이어서 풀기」를 파이썬 기초 쪽에 적는다 */
  remember?: string;
  /** 중세 캐릭터 2배가 붙는 문제인가(파이썬 기초의 코드 고치기, DB에 2배 SQL을 적용한 뒤에만) */
  double?: boolean;
}

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/practice/bank", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => null) : null;
  if (!r?.ok || !d) throw new Error((d as { message?: string } | null)?.message ?? "채점 서버에 닿지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

const subscribeReady = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
const same = (a: string, b: string) => a.replace(/\s+$/gm, "").trimEnd() === b.replace(/\s+$/gm, "").trimEnd();

export default function BankFix({ item, subjectName, userId, prev, next, footprints, earn: firstEarn, remember, double = false }: Props) {
  const p = item.fix;
  const mode = isFixMode(item.mode) ? item.mode : "edit";
  const label = FIX_MODES[mode];
  const [fp, setFp] = useState<Fp | null>(footprints ?? null);
  const [earn, setEarn] = useState<StageEarn>(firstEarn ?? {});
  const state = useBankProgress(userId)[item.id];
  const [edited, setEdited] = useState<string | null>(null);
  const [output, setOutput] = useState<PythonRun | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  const cheer = usePracticeCheer();
  const py = usePython();
  const ready = useSyncExternalStore(subscribeReady, clientReady, serverReady);
  const storageKey = trainAnswerKey(userId, item.id, 1);
  useEffect(() => { if (remember) rememberPractice(userId, remember, item.id); else setBankLast(userId, item.subject, item.id); }, [userId, remember, item.subject, item.id]);
  const { boot } = py;
  // 화면이 열리면 파이썬을 미리 받아 둔다. 한 박자 늦게 부르는 이유: 개발 모드는 효과를 두 번 돌리는데, 그 사이 usePython이 일꾼을 멈춰 버린다
  useEffect(() => { const t = window.setTimeout(boot, 0); return () => window.clearTimeout(t); }, [boot]);

  // 쓰던 답안(초안) → 맞혔던 답안 → 처음 코드 순서로 되살린다(3단계 문제와 같은 저장 방식)
  const code = edited ?? (ready ? readTrainAnswer(storageKey, p.starter) as string : p.starter);
  const untouched = same(code, p.starter);
  const editCode = (value: string) => { setEdited(value); saveTrainAnswer(storageKey, "draft", value); };
  const resetCode = () => {
    if (!untouched && !confirm("고친 내용을 지우고 처음 코드로 되돌릴까요? 맞혔던 답안은 보관해요.")) return;
    clearTrainDraft(storageKey);
    setEdited(p.starter); setOutput(null); setNote(null);
  };

  const runCode = async (check: boolean) => {
    if (busy) return;
    setBusy(true); setNote(null); setOutput(null);
    const r = await py.run(code);
    setOutput(r);
    if (check) {
      if (!r.ok) setNote({ good: false, text: "코드에 오류가 있어요. 실행 결과의 오류 글을 읽고 고쳐 보세요." });
      else {
        try {
          const { result } = await post<{ result: { correct: boolean; answer?: string; fp?: FpResult | null } }>({ do: "fix", problem: item.id, answer: { output: r.out.slice(0, 15000) } });
          if (result.correct) {
            saveTrainAnswer(storageKey, "correct", code);
            markBank(userId, item.id, true);
            cheer("문제 완료!");
            const got = result.fp;
            if (got) { setFp({ today: got.today, cap: got.cap, bonus: got.bonus }); if (got.gained > 0) footprintsChanged(); setEarn((e) => earnAfter(e, 1, { correct: true, gained: got.gained, already: got.already })); }
            setAnswer(result.answer ?? "");
            const fpText = gainedText(got);
            setNote({ good: true, text: `정답이에요.${fpText ? ` ${fpText}` : ""} 아래 해설을 읽고 다음 문제로 가 보세요.` });
          } else setNote({ good: false, text: untouched ? "처음 코드 그대로예요. 할 일을 보고 코드를 고친 뒤 다시 채점해 보세요." : "출력이 예시와 달라요. 실행 결과와 출력 예시를 한 줄씩 비교해 보세요." });
        } catch (e) { setNote({ good: false, text: (e as Error).message }); }
      }
    }
    setBusy(false);
  };

  const reveal = async () => {
    if (busy) return;
    if (!confirm("정답을 볼까요? 이 문제는 「정답 봄」으로 표시돼요.")) return;
    setBusy(true);
    try {
      const { reveal: a } = await post<{ reveal: { answer: string; code?: string } }>({ do: "reveal", problem: item.id });
      if (a.code) setEdited(a.code);
      setAnswer(a.answer); setOutput(null);
      if (!state?.ok) markBank(userId, item.id, false);
      setEarn((e) => earnAfter(e, 1, "reveal"));
      setNote({ good: true, text: "정답 코드를 채워 두었어요. 처음 코드와 어디가 다른지 읽어 보세요." });
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  };

  const waiting = py.state === "loading" ? "파이썬을 준비하는 중… (처음 한 번만 조금 걸려요)"
    : py.state === "error" ? "파이썬을 불러오지 못했어요. 새로고침해 보세요." : "▶ 실행을 눌러 보세요";

  return (
    <main className="min-w-0 py-2">
      <p className="eyebrow text-mocha-deep">{item.level ? `난이도 ${item.level}/5, ` : ""}출처 {item.origin}<span className="sr-only">, {subjectName}, {item.unit}</span></p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
        <h1 className="min-w-0 flex-1 text-xl font-bold sm:text-2xl"><span className="mr-2 inline-block align-middle leading-none"><KindSticker kind="fix" mode={mode} big /></span>{item.title}</h1>
        <RewardBox kind="write" earn={earn} fp={fp} train={double} />
      </div>

      {/* 유형 이름표: 문제 글 위에서 이 문제가 무엇을 하는 문제인지 먼저 알려 준다 */}
      <section aria-label="문제 유형" className="mt-4 rounded-2xl border border-mocha/40 bg-mocha-tint px-5 py-3">
        <p className="text-base font-bold text-ink">{label.name}</p>
        <p className="mt-0.5 text-sm text-ink-soft">{label.guide}{state ? (state.ok ? " 이미 푼 문제예요. 다시 풀어 봐도 돼요." : " 정답을 본 문제예요. 다시 풀어 볼 수 있어요.") : ""}</p>
      </section>

      <section className="mt-3 rounded-2xl border border-line bg-paper p-5"><GuideMarkdown source={item.problem} /></section>

      <section className="mt-4 rounded-2xl border border-line bg-paper p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-xs font-bold text-mute">코드 편집기{untouched ? " (처음 코드)" : " (고치는 중)"}</p>
          <button type="button" disabled={busy || !ready || untouched} onClick={resetCode} className="rounded-full border border-line-strong px-3 py-1 text-xs font-semibold text-ink-soft hover:border-mocha hover:text-ink disabled:opacity-40">처음 코드로</button>
        </div>
        <textarea aria-label={`${label.name}: 코드 편집기`} value={code} spellCheck={false} autoCapitalize="off" autoComplete="off"
          rows={Math.max(6, code.split("\n").length + 2)}
          onChange={(e) => editCode(e.target.value)}
          onKeyDown={(e) => {
            if (e.key !== "Tab" || e.shiftKey) return;
            e.preventDefault();
            const t = e.currentTarget, s = t.selectionStart, v = t.value.slice(0, s) + "    " + t.value.slice(t.selectionEnd);
            editCode(v);
            requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; });
          }}
          className="mt-2 w-full rounded-xl border-0 bg-ink p-4 font-mono text-sm leading-6 text-[#f5efe8] outline-none focus:ring-2 focus:ring-mocha" />
        <p className="mt-1 text-xs text-mute">{rewardText(fp, WRITE_REWARD, false, double) ?? "코드를 고친 뒤 실행해서 출력 예시와 같아지면 통과예요."}</p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <p className="text-xs font-bold text-mute">출력 예시 (이렇게 나와야 해요)</p>
            <pre className="mt-1 min-h-12 max-h-96 overflow-auto rounded-xl bg-cream p-3 font-mono text-sm">{p.expected}</pre>
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-mute">실행 결과</p>
            <pre aria-live="polite" className={`mt-1 min-h-12 max-h-96 overflow-auto whitespace-pre-wrap rounded-xl p-3 font-mono text-sm ${output && !output.ok ? "bg-[#fdecea] text-[#b3261e]" : "bg-cream"}`}>
              {output ? (output.out + (output.error ? (output.out ? "\n" : "") + output.error : "")) || "(출력 없음)" : waiting}
            </pre>
          </div>
        </div>

        {note && <p role="status" className={`mt-4 rounded-xl px-4 py-2 text-sm font-semibold ${note.good ? "bg-[#eef6e8]" : "bg-[#fdecea] text-[#b3261e]"}`}>{note.text}</p>}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy || py.state === "error"} onClick={() => void runCode(false)} className="rounded-full bg-cream px-5 py-2 text-sm font-bold disabled:opacity-50">▶ 실행만</button>
          <button type="button" disabled={busy || py.state === "error"} onClick={() => void runCode(true)} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? (py.state === "ready" ? "실행하는 중…" : "파이썬 준비 중…") : "실행하고 채점하기"}</button>
          {!state && answer === null && <button type="button" disabled={busy} onClick={() => void reveal()} className="rounded-full px-4 py-2 text-sm text-mute hover:text-ink">정답 보기</button>}
          {(state || answer !== null) && next && <Link href={next.href} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 문제 →</Link>}
        </div>
        <p className="mt-3 text-xs text-mute">코드는 이 브라우저 안에서만 실행돼요. 채점할 때는 실행 결과(출력)만 보내요.</p>
      </section>

      {answer !== null && (
        <section className="mt-4 rounded-2xl border border-line bg-cream p-5" aria-label="해설">
          <p className="eyebrow text-mocha-deep">{mode === "bug" ? "왜 틀렸을까요" : "무엇을 바꿨나요"}</p>
          {answer ? <div className="mt-2"><GuideMarkdown source={answer} /></div> : <p className="mt-2 text-sm text-mute">해설이 없어요.</p>}
        </section>
      )}

      <nav aria-label="앞뒤 문제" className="mt-4 flex justify-between gap-3 text-sm">
        {prev ? <Link href={prev.href} className="min-w-0 truncate text-mute hover:text-mocha">← {prev.title}</Link> : <span />}
        {next ? <Link href={next.href} className="min-w-0 truncate text-right text-mute hover:text-mocha">{next.title} →</Link> : <span />}
      </nav>
    </main>
  );
}
