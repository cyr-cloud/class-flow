"use client";

// 과정 복습 문제(PRAC-10) 가운데 코드가 아닌 단계: 넣을 것 고르기(여러 개) · 프롬프트 고치기(하나) · 프롬프트 빈칸.
// 채점은 서버가 하고, 맞히거나 「정답 보기」를 눌러야 해설을 받는다. 진도는 이 브라우저(localStorage)에만 둔다.

import Link from "next/link";
import { useEffect, useState } from "react";
import GuideMarkdown from "@/components/lecture/GuideMarkdown";
import { ConceptBox, HelpBox, QuestionBox, StoryBox } from "./ProblemSections";
import { bankPath, isFixMode, type BankItem } from "@/lib/practice/tree";
import { markBank, setBankLast, useBankProgress } from "@/lib/practice/bankProgress";
import { footprintsChanged } from "@/lib/footprints/changed";
import { gainedText, RewardBox, type Fp, type FpResult } from "./BankFootprints";
import { earnAfter, rewardKind, type StageEarn } from "@/lib/practice/reward";
import { usePracticeCheer } from "./PracticeCheer";
import KindSticker from "./KindSticker";
import { MatchBoard, OrderBoard, SpotBoard } from "./QuizBoards";

type Near = { id: string; title: string } | undefined;
interface Props { item: BankItem; subjectName: string; userId: string; prev: Near; next: Near; footprints?: Fp | null; earn?: StageEarn }
type Result = { correct: boolean; wrong?: number[]; answer?: string; hint?: string; hints?: string[]; words?: string[]; hit?: number; total?: number; fp?: FpResult | null };

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/practice/bank", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = r ? await r.json().catch(() => null) : null;
  if (!r?.ok || !d) throw new Error((d as { message?: string } | null)?.message ?? "잠시 후 다시 시도해주세요.");
  return d as T;
}

const NUM = "①②③④⑤⑥⑦⑧⑨";

export default function BankQuiz({ item, subjectName, userId, prev, next, footprints, earn: firstEarn }: Props) {
  const cheer = usePracticeCheer();
  const [fp, setFp] = useState<Fp | null>(footprints ?? null);
  const [earn, setEarn] = useState<StageEarn>(firstEarn ?? {});
  const [missed, setMissed] = useState(false);
  const state = useBankProgress(userId)[item.id];
  const multi = (item.pickCount ?? 1) > 1;
  const blankCount = item.fill ? [...item.fill.matchAll(/\[\[(\d+)\]\]/g)].length : 0;
  const [picks, setPicks] = useState<number[]>([]);
  // 순서 놓기: 자리마다 카드 번호 · 짝맞추기: 항목마다 고른 번호(-1 = 아직)
  const arrange = item.kind === "order" || item.kind === "match";
  const firstTry = item.kind === "pick" || item.kind === "spot"; // 처음 한 번에 맞혀야 발자국
  const [placed, setPlaced] = useState<number[]>(() => (item.kind === "order" ? (item.cards ?? []).map((_, i) => i) : (item.left ?? []).map(() => -1)));
  const [fills, setFills] = useState<string[]>(() => Array.from({ length: blankCount }, () => ""));
  const [wrong, setWrong] = useState<number[]>([]);
  const [note, setNote] = useState<{ good: boolean; text: string; more?: string } | null>(null);
  // 낱말 보기(PRAC-44): 한 번 틀리면 서버가 낱말 넷을 보내고, 버튼을 눌러야 펼친다
  const [words, setWords] = useState<string[] | null>(null);
  const [wordsOpen, setWordsOpen] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [rightPicks, setRightPicks] = useState<number[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { setBankLast(userId, item.subject, item.id); }, [userId, item.subject, item.id]);
  const done = answer !== null;

  const toggle = (i: number) => {
    if (done) return;
    setNote(null);
    setPicks((p) => (multi ? (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]) : [i]));
  };

  async function submit() {
    if (busy || done) return;
    if (item.kind === "pick" && !picks.length) { setNote({ good: false, text: "보기를 골라 주세요." }); return; }
    if (item.kind === "fill" && fills.some((f) => !f.trim())) { setNote({ good: false, text: "빈칸을 모두 채워 주세요." }); return; }
    if (item.kind === "spot" && !picks.length) { setNote({ good: false, text: "줄을 눌러 골라 주세요." }); return; }
    if (item.kind === "match" && placed.includes(-1)) { setNote({ good: false, text: "아직 고르지 않은 항목이 있어요. 모두 골라 주세요." }); return; }
    setBusy(true); setNote(null);
    try {
      const { result } = await post<{ result: Result }>(arrange ? { do: "arrange", problem: item.id, answer: placed } : firstTry ? { do: "pick", problem: item.id, picks } : { do: "fill", problem: item.id, answers: fills });
      if (!result.correct) setMissed(true);
      setEarn((e) => earnAfter(e, 1, { correct: result.correct, gained: result.fp?.gained, already: result.fp?.already }, firstTry));
      if (result.correct) {
        setAnswer(result.answer ?? ""); setWrong([]); setRightPicks(picks);
        cheer(); // 정답 치즈 기사(PRAC-27)
        markBank(userId, item.id, true);
        if (result.fp) { setFp({ today: result.fp.today, cap: result.fp.cap, bonus: result.fp.bonus }); if (result.fp.gained > 0) footprintsChanged(); }
        const fpText = gainedText(result.fp, missed && firstTry);
        setNote({ good: true, text: `정답이에요.${fpText ? ` ${fpText}` : ""} 아래 해설을 읽고 다음 문제로 가 보세요.` });
      } else if (item.kind === "fill") {
        setWrong(result.wrong ?? []);
        if (result.words) setWords(result.words);
        const ws = result.wrong ?? [];
        setNote({ good: false, text: blankCount === 1 ? "빈칸이 달라요. 다시 써 보세요." : `${ws.map((n) => NUM[n - 1]).join(", ")} 빈칸이 달라요. 다시 써 보세요.`,
          more: result.hints?.length ? result.hints.map((h, i) => (blankCount === 1 ? h : `${NUM[ws[i] - 1]} ${h}`)).join("\n\n") : undefined });
      } else if (arrange) {
        setNote({ good: false, text: `${result.total}개 가운데 ${result.hit}개가 맞았어요. 다시 맞춰 보세요.`, more: result.hint });
      } else if (item.kind === "spot") {
        setNote({ good: false, text: "그 줄이 아니에요. 다시 골라 보세요.", more: result.hint });
      } else {
        setNote({ good: false, text: multi ? `아니에요. 골라야 할 것은 ${item.pickCount}개예요. 다시 골라 보세요.` : "아니에요. 다시 골라 보세요.", more: result.hint });
      }
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  }

  async function reveal() {
    if (busy || done) return;
    if (!confirm("정답을 볼까요? 이 문제는 「정답 봄」으로 표시돼요.")) return;
    setBusy(true);
    try {
      const { reveal: r } = await post<{ reveal: { answer: string; correct?: number | number[]; blanks?: string[] } }>({ do: "reveal", problem: item.id });
      setAnswer(r.answer);
      if (Array.isArray(r.correct) && arrange) setPlaced(r.correct);
      else if (Array.isArray(r.correct)) { setPicks(r.correct); setRightPicks(r.correct); }
      if (r.blanks) setFills(r.blanks);
      setWrong([]); setNote(null);
      if (!state?.ok) markBank(userId, item.id, false);
      setEarn((e) => earnAfter(e, 1, "reveal"));
    } catch (e) { setNote({ good: false, text: (e as Error).message }); }
    setBusy(false);
  }

  return (
    <main className="min-w-0 py-2">
      <p className="eyebrow text-mocha-deep">{item.level ? `난이도 ${item.level}/5, ` : ""}출처 {item.origin}<span className="sr-only">, {subjectName}, {item.unit}</span></p>
      <div className="mt-1 flex flex-wrap items-start justify-between gap-2">
        <h1 className="min-w-0 flex-1 text-xl font-bold sm:text-2xl"><span className="mr-2 inline-block align-middle leading-none"><KindSticker kind={item.kind} mode={item.mode} big /></span>{item.title}</h1>
        <RewardBox kind={rewardKind(item.kind)} earn={earn} fp={fp} firstTry={firstTry} />
      </div>
      <p className="mt-1 text-xs text-mute">
        {item.kind === "order" ? "카드를 알맞은 순서로 놓고 채점해 보세요." : item.kind === "match" ? (item.mode === "ox" ? "문장마다 O나 X를 고른 뒤 채점해 보세요." : item.mode === "pair" ? "항목마다 짝이 되는 ㄱ, ㄴ, ㄷ을 고른 뒤 채점해 보세요." : "카드마다 들어갈 칸을 고른 뒤 채점해 보세요.") : item.kind === "spot" ? (multi ? `문제에서 묻는 줄을 모두(${item.pickCount}개) 고른 뒤 채점해 보세요.` : "문제에서 묻는 줄 하나를 고른 뒤 채점해 보세요.") : item.kind === "fill" ? (blankCount === 1 ? "빈칸 ① 하나를 채우고 채점해 보세요." : "빈칸을 모두 채우고 채점해 보세요.") : multi ? `알맞은 것을 모두(${item.pickCount}개) 고른 뒤 채점해 보세요.` : "하나를 고른 뒤 채점해 보세요."}
        {state ? (state.ok ? ", 풀었어요" : ", 정답을 봤어요") : ""}
      </p>

      {item.sections
        ? <><StoryBox s={item.sections} /><ConceptBox s={item.sections} /><QuestionBox s={item.sections} /></>
        : <section className="mt-4 rounded-2xl border border-line bg-paper p-5"><GuideMarkdown source={item.problem} /></section>}

      {item.kind === "pick" && item.options && (
        <ol className="mt-4 space-y-2" aria-label={multi ? "여러 개 고르기" : "하나 고르기"}>
          {item.options.map((o, i) => {
            const on = picks.includes(i);
            const right = rightPicks?.includes(i);
            return (
              <li key={i}>
                <button type="button" onClick={() => toggle(i)} disabled={busy || done} aria-pressed={on}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${right ? "border-tendril bg-tendril/10 font-bold" : on ? "border-mocha bg-mocha-tint font-semibold" : "border-line bg-paper hover:border-mocha"}`}>
                  {multi
                    ? <span aria-hidden className={`mt-0.5 size-4 shrink-0 rounded border-2 ${on || right ? "border-mocha bg-mocha" : "border-line-strong bg-paper"}`} />
                    : <span className="shrink-0 font-bold tabular-nums">{NUM[i]}</span>}
                  <span className="min-w-0">{o}</span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {item.kind === "order" && item.cards && <OrderBoard cards={item.cards} value={placed} onChange={(v) => { setNote(null); setPlaced(v); }} done={done} busy={busy} />}
      {item.kind === "match" && item.left && item.right && <MatchBoard mode={!item.mode || isFixMode(item.mode) ? "pair" : item.mode} left={item.left} right={item.right} value={placed} onChange={(v) => { setNote(null); setPlaced(v); }} done={done} busy={busy} />}
      {item.kind === "spot" && item.lines && <SpotBoard lines={item.lines} picks={picks} right={rightPicks} onToggle={toggle} done={done} busy={busy} />}

      {item.kind === "fill" && item.fill && (
        <pre className="mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl border border-line bg-cream p-4 text-sm leading-9">
          {item.fill.split(/(\[\[\d+\]\])/).map((part, i) => {
            const m = /^\[\[(\d+)\]\]$/.exec(part);
            if (!m) return <span key={i}>{part}</span>;
            const n = Number(m[1]);
            return (
              <input key={i} aria-label={`${NUM[n - 1]} 빈칸${item.blankLabels?.[n - 1] ? `: ${item.blankLabels[n - 1]}` : ""}`} value={fills[n - 1] ?? ""} disabled={done}
                placeholder={NUM[n - 1]} spellCheck={false} autoComplete="off"
                size={Math.max(6, (fills[n - 1] ?? "").length + 2)}
                onChange={(e) => { const v = [...fills]; v[n - 1] = e.target.value; setFills(v); setWrong((w) => w.filter((x) => x !== n)); }}
                onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
                className={`mx-0.5 rounded-md border-2 bg-paper px-1.5 py-0.5 text-center font-semibold outline-none focus:border-mocha ${wrong.includes(n) ? "border-[#e0392b]" : done ? "border-tendril" : "border-line-strong"}`} />
            );
          })}
        </pre>
      )}
      {/* 빈칸마다 무엇을 넣는지 늘 보이게(2026-12-14 사용자 「각 빈칸에 뭐가 들어가야 하는지 명확히」) */}
      {item.kind === "fill" && !!item.blankLabels?.length && (
        <ul className="mt-2 space-y-1 text-sm">
          {item.blankLabels.map((l, i) => (
            <li key={i} className="rounded-lg bg-mocha-tint px-3 py-1.5"><b className="text-mocha-deep">{NUM[i]} 빈칸에 넣을 것</b> — {l}</li>
          ))}
        </ul>
      )}

      {item.sections && <HelpBox s={item.sections} />}

      {note && (
        <div role="status" className={`mt-4 rounded-xl px-4 py-2 text-sm ${note.good ? "bg-[#eef6e8]" : "bg-[#fdecea]"}`}>
          <p className={`font-semibold ${note.good ? "" : "text-[#b3261e]"}`}>{note.text}</p>
          {note.more && <div className="mt-1 text-ink-soft"><GuideMarkdown source={note.more} /></div>}
        </div>
      )}

      {words && wordsOpen && !done && (
        <div className="mt-3 rounded-xl border border-line bg-paper p-3" role="group" aria-label="낱말 보기">
          <p className="text-xs text-mute">알맞은 낱말을 누르면 빈칸에 들어가요. 그다음 「채점하기」를 눌러요.</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {words.map((w) => (
              <button key={w} type="button" disabled={busy} aria-pressed={fills[0] === w}
                onClick={() => { setFills([w]); setWrong([]); setNote(null); }}
                className={`min-h-11 rounded-full border-2 px-4 text-sm font-semibold ${fills[0] === w ? "border-mocha bg-mocha-tint" : "border-line-strong bg-paper hover:border-mocha"}`}>{w}</button>
            ))}
          </div>
        </div>
      )}

      {/* 고르기 발자국 규칙(PRAC-18): 채점 전에 작게 안내 */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {!done && <button type="button" onClick={() => void submit()} disabled={busy} className="rounded-full bg-ink px-5 py-2 text-sm font-bold text-white disabled:opacity-50">{busy ? "채점하는 중…" : "채점하기"}</button>}
        {!done && words && !wordsOpen && <button type="button" onClick={() => setWordsOpen(true)} disabled={busy} className="rounded-full border border-mocha px-4 py-2 text-sm font-bold text-mocha-deep disabled:opacity-50">낱말 보기</button>}
        {!done && <button type="button" onClick={() => void reveal()} disabled={busy} className="rounded-full px-4 py-2 text-sm text-mute hover:text-ink">정답 보기</button>}
        {done && next && <Link href={bankPath(item.subject, next.id)} className="ml-auto rounded-full bg-mocha px-5 py-2 text-sm font-bold text-white">다음 문제 →</Link>}
      </div>

      {answer !== null && (
        <section className="mt-5 rounded-2xl border border-line bg-cream p-5" aria-label="정답과 해설">
          <p className="eyebrow text-mocha-deep">정답과 해설</p>
          {answer ? <div className="mt-2"><GuideMarkdown source={answer} /></div> : <p className="mt-2 text-sm text-mute">해설이 없어요.</p>}
        </section>
      )}

      <nav aria-label="앞뒤 문제" className="mt-6 flex justify-between gap-3 text-sm">
        {prev ? <Link href={bankPath(item.subject, prev.id)} className="min-w-0 truncate text-mute hover:text-mocha">← {prev.title}</Link> : <span />}
        {next ? <Link href={bankPath(item.subject, next.id)} className="min-w-0 truncate text-right text-mute hover:text-mocha">{next.title} →</Link> : <span />}
      </nav>
    </main>
  );
}
