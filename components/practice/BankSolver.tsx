"use client";

// 문제은행(PRAC-08) 문제 하나.
// 객관식: 고르면 서버가 채점 → 맞히면 해설, 틀리면 다시 고른다. 「정답 보기」도 있다.
// 읽기 문제(Java·SQL·웹 등 브라우저에서 돌릴 수 없는 코드): 직접 풀어 본 뒤 「정답 보기」로 비교하고 「풀었어요」로 표시한다.
// 진도는 이 브라우저(localStorage)에만 둔다. 발자국 없음.

import Link from "next/link";
import { useEffect, useState } from "react";
import GuideMarkdown from "@/components/lecture/GuideMarkdown";
import { bankPath, type BankItem } from "@/lib/practice/tree";
import { markBank, setBankLast, useBankProgress } from "@/lib/practice/bankProgress";

/** 보기 글자의 `코드`만 코드 모양으로(보기는 한 줄이라 마크다운 전체를 쓰지 않는다) */
function InlineCode({ text }: { text: string }) {
  return <>{text.split(/(`[^`]+`)/).map((t, i) => (t.startsWith("`") && t.endsWith("`") && t.length > 2
    ? <code key={i} className="rounded bg-cream px-1 font-mono text-[0.95em]">{t.slice(1, -1)}</code> : <span key={i}>{t}</span>))}</>;
}

type Near = { id: string; title: string } | undefined;
interface Props { item: BankItem; subjectName: string; userId: string; prev: Near; next: Near }

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/practice/bank", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = r ? await r.json().catch(() => null) : null;
  if (!r || !r.ok || !data) throw new Error((data as { message?: string } | null)?.message ?? "잠시 후 다시 시도해주세요.");
  return data as T;
}

export default function BankSolver({ item, subjectName, userId, prev, next }: Props) {
  const state = useBankProgress(userId)[item.id];
  const [answer, setAnswer] = useState<string | null>(null);
  const [correct, setCorrect] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { setBankLast(userId, item.subject, item.id); }, [userId, item.subject, item.id]);

  async function choose(pick: number) {
    if (busy || correct !== null) return;
    setBusy(true); setError("");
    try {
      const { result } = await post<{ result: { correct: boolean; answer?: string } }>({ do: "choose", problem: item.id, pick });
      if (result.correct) { setCorrect(pick); setAnswer(result.answer ?? ""); markBank(userId, item.id, true); }
      else setWrong((w) => [...w, pick]);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  async function reveal() {
    if (busy) return;
    setBusy(true); setError("");
    try {
      const { reveal: r } = await post<{ reveal: { answer: string; correct?: number } }>({ do: "reveal", problem: item.id });
      setAnswer(r.answer);
      if (typeof r.correct === "number") { setCorrect(r.correct); markBank(userId, item.id, false); }
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  return (
    <main className="min-w-0 py-2">
      <p className="eyebrow text-mocha-deep">출처 {item.origin}<span className="sr-only"> · {subjectName} · {item.unit}</span></p>
      <h1 className="mt-1 text-xl font-bold sm:text-2xl"><InlineCode text={item.title} /></h1>
      <p className="mt-1 text-xs text-mute">
        {item.kind === "choice" ? "보기를 골라 보세요. 틀리면 다시 고를 수 있어요." : "직접 풀어 본 뒤 정답과 비교해 보세요. 진도는 이 브라우저에 저장돼요."}
        {state ? (state.ok ? " · 풀었어요" : " · 정답을 봤어요") : ""}
      </p>

      {item.problem && <section className="mt-5 rounded-2xl border border-line bg-paper p-5"><GuideMarkdown source={item.problem} /></section>}

      {item.kind === "choice" && item.options && (
        <ol className="mt-4 space-y-2">
          {item.options.map((o, i) => {
            const isRight = correct === i, isWrong = wrong.includes(i);
            return (
              <li key={i}>
                <button type="button" onClick={() => choose(i)} disabled={busy || correct !== null || isWrong}
                  className={`flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${isRight ? "border-tendril bg-tendril/10 font-bold" : isWrong ? "border-line bg-cream text-mute line-through" : "border-line bg-paper hover:border-mocha"}`}>
                  <span className="shrink-0 font-bold tabular-nums">{"①②③④⑤⑥⑦⑧⑨"[i]}</span>
                  <span className="min-w-0"><InlineCode text={o} /></span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {answer === null && (
          <button type="button" onClick={reveal} disabled={busy} className="rounded-full border border-line-strong px-4 py-2 text-sm font-semibold hover:border-mocha">정답 보기</button>
        )}
        {item.kind === "read" && (
          <button type="button" onClick={() => markBank(userId, item.id, true, !!state)} aria-pressed={!!state?.ok}
            className={`rounded-full px-4 py-2 text-sm font-bold ${state?.ok ? "bg-tendril text-white" : "bg-ink text-white hover:bg-mocha-deep"}`}>
            {state?.ok ? "풀었어요 (다시 누르면 취소)" : "풀었어요"}
          </button>
        )}
        {correct !== null && wrong.length === 0 && state?.ok && <span className="text-sm font-bold text-tendril">정답이에요</span>}
        {wrong.length > 0 && correct === null && <span className="text-sm text-mute">아니에요. 다시 골라 보세요.</span>}
        {error && <span className="text-sm text-mocha-deep" role="alert">{error}</span>}
      </div>

      {answer !== null && (
        <section className="mt-5 rounded-2xl border border-line bg-cream p-5" aria-label="정답과 해설">
          <p className="eyebrow text-mocha-deep">정답 · 해설</p>
          {answer ? <div className="mt-2"><GuideMarkdown source={answer} /></div> : <p className="mt-2 text-sm text-mute">해설이 없어요.</p>}
        </section>
      )}

      <nav className="mt-8 flex justify-between gap-3 text-sm" aria-label="이전·다음 문제">
        {prev ? <Link href={bankPath(item.subject, prev.id)} className="min-w-0 truncate text-ink-soft hover:text-ink">← <InlineCode text={prev.title} /></Link> : <span />}
        {next ? <Link href={bankPath(item.subject, next.id)} className="min-w-0 truncate text-right font-bold hover:text-mocha-deep"><InlineCode text={next.title} /> →</Link> : <span />}
      </nav>
    </main>
  );
}
