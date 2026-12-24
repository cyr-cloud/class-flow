"use client";

// CLS-109 복습폼 — 학생은 한 장에서 혼자 풀어 제출하고, 강사는 구글 폼 「응답 요약」처럼 문항별 집계를 본다.
// 2026-12-24 사용자 「구글폼은 좀 투박해서 가독성 좋고 세련되게」: 카드 한 장 = 문항 하나, 숫자는 크게, 색은 차분하게.
import { useCallback, useState, useSyncExternalStore } from "react";
import { emptyLive, liveClient } from "@/lib/live/client";
import { useResponderId } from "@/lib/lecture/useDeck";
import { SURVEY_COLORS } from "@/lib/lecture/survey";
import { formScore, formSummary, hasQuiz, type FormAnswer, type FormContent, type FormItem, type ItemSummary } from "@/lib/lecture/reviewForm";
const empty = () => emptyLive;
const RIGHT = "#3f8f5a";
const pct = (n: number, d: number) => (d ? Math.round(n / d * 100) : 0);

function Badge({ item }: { item: FormItem }) {
  const [text, cls] = item.kind === "choice" ? (item.a === undefined && !item.quiz ? ["객관식", "bg-[#e7eef2] text-[#456276]"] : ["퀴즈", "bg-[#ece7f6] text-[#5b4a8a]"])
    : item.kind === "scale" ? ["척도", "bg-[#f3ece2] text-[#795442]"]
    : item.private ? ["🔒 강사만", "bg-[#f6e6e6] text-[#a44747]"] : ["의견", "bg-[#e9efe4] text-[#667a45]"];
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}>{text}</span>;
}

function ItemHead({ n, item, right }: { n: number; item: FormItem; right?: React.ReactNode }) {
  return <div className="flex items-start gap-3">
    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">{n}</span>
    <div className="min-w-0 flex-1">
      <div className="mb-1 flex flex-wrap items-center gap-2"><Badge item={item} />{right}</div>
      <p className="break-words text-base font-semibold leading-snug text-ink sm:text-lg [overflow-wrap:anywhere]">{item.q}</p>
    </div>
  </div>;
}

/** 강사 화면 — 문항 하나의 집계 */
function SummaryCard({ n, item, sum, total, reveal, opened, onOpen }: { n: number; item: FormItem; sum: ItemSummary; total: number; reveal: boolean; opened: boolean; onOpen: (v: boolean) => void }) {
  const head = <span className="ml-auto text-xs text-mute">응답 {sum.answered}개</span>;
  return <article className="rounded-2xl border border-line bg-white p-5 shadow-sm">
    <ItemHead n={n} item={item} right={<>
      {sum.kind === "choice" && sum.right !== null && reveal && <span className="rounded-full bg-[#e6f2ea] px-2.5 py-0.5 text-xs font-semibold text-[#2f6e44]">정답률 {pct(sum.right, sum.answered)}% · {sum.right}/{sum.answered}명</span>}
      {sum.kind === "scale" && sum.average !== null && <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-mocha-deep">평균 {sum.average} / {item.kind === "scale" ? item.max : ""}</span>}
      {head}</>} />
    <div className="mt-4 pl-10">
      {sum.kind === "choice" && item.kind === "choice" && <ul className="space-y-2.5">{item.o.map((label, i) => {
        const right = reveal && item.a === i; const p = pct(sum.counts[i], sum.answered);
        const color = reveal && item.a !== undefined ? (right ? RIGHT : "#c9c5bf") : SURVEY_COLORS[i % SURVEY_COLORS.length];
        return <li key={i}>
          <div className="flex items-baseline justify-between gap-3 text-sm sm:text-base"><span className={`min-w-0 [overflow-wrap:anywhere] ${right ? "font-bold text-[#2f6e44]" : "text-ink-soft"}`}>{right && "✓ "}{label}</span><span className="shrink-0 tabular-nums text-ink"><b>{sum.counts[i]}</b>명 <span className="text-mute">· {p}%</span></span></div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-[#efece7]"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${p}%`, background: color }} /></div>
        </li>; })}</ul>}
      {sum.kind === "scale" && item.kind === "scale" && (() => { const max = Math.max(1, ...sum.counts); return <div>
        <div className="flex h-36 items-end gap-1.5">{sum.counts.map((c, i) => <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
          <span className="text-xs tabular-nums text-ink-soft">{c || ""}</span>
          <div className="w-full rounded-t-md transition-[height] duration-500" style={{ height: `${c / max * 100}%`, minHeight: c ? 6 : 2, background: c ? "#795442" : "#e6e2dc" }} />
          <span className="text-xs font-semibold text-mute">{i + 1}</span>
        </div>)}</div>
        <div className="mt-1 flex justify-between text-xs text-mute"><span>← {item.low}</span><span>{item.high} →</span></div>
      </div>; })()}
      {sum.kind === "text" && (item.kind === "text" && item.private && !opened
        ? <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#f6f1ec] p-4 text-sm text-ink-soft"><span>🔒 강사만 보는 의견 {sum.answered}개 — 화면을 공유 중이면 펼치지 마세요.</span><button type="button" onClick={() => onOpen(true)} className="rounded-lg bg-ink px-3 py-1.5 text-xs text-white">펼쳐 보기</button></div>
        : sum.texts.length ? <div>{item.kind === "text" && item.private && <button type="button" onClick={() => onOpen(false)} className="mb-3 rounded-lg border border-line px-3 py-1 text-xs text-ink-soft">🔒 다시 접기</button>}
            <div className="columns-1 gap-3 md:columns-2">{sum.texts.map((t, i) => <blockquote key={i} className="mb-3 break-inside-avoid whitespace-pre-wrap rounded-xl border-l-4 border-[#d9cbbd] bg-[#faf7f2] px-4 py-3 text-sm leading-relaxed text-ink [overflow-wrap:anywhere] sm:text-base">{t}</blockquote>)}</div></div>
          : <p className="text-sm text-mute">아직 의견이 없어요.</p>)}
    </div>
    {total > 0 && sum.answered < total && <p className="mt-3 pl-10 text-xs text-mute">{total - sum.answered}명은 이 문항을 건너뛰었어요.</p>}
  </article>;
}

export default function ReviewFormSlide({ sessionId, content, teacher }: { sessionId: string; content: FormContent; teacher: boolean }) {
  const subscribe = useCallback((fn: () => void) => liveClient(sessionId).subscribe(fn), [sessionId]);
  const snapshot = useCallback(() => liveClient(sessionId).snapshot(), [sessionId]);
  const state = useSyncExternalStore(subscribe, snapshot, empty);
  const responderId = useResponderId();
  const responses = (state.surveyResponses ?? []).filter(r => r.slideId === content.id && Array.isArray(r.answers));
  const mine = responses.find(r => r.responderId === responderId);
  const reveal = !!state.session.revealAnswer && state.deck?.slides.find(s => s.slideNo === state.session.currentSlide)?.content?.id === content.id;
  const quiz = hasQuiz(content);
  const [draft, setDraft] = useState<FormAnswer[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [opened, setOpened] = useState(false);
  const answers = draft ?? mine?.answers ?? content.items.map(() => null);
  const done = answers.filter(a => a !== null && a !== "").length;
  const set = (i: number, v: FormAnswer) => setDraft(answers.map((a, k) => (k === i ? v : a)));

  if (teacher) {
    const s = formSummary(content, responses);
    return <section aria-label="복습폼 응답 요약" className="flex h-full min-h-80 min-w-0 flex-col rounded-xl bg-[#faf7f2] text-ink">
      <header className="border-b border-line px-5 pb-4 pt-5 sm:px-8">
        <p className="text-xs font-semibold tracking-wide text-mocha">📝 복습폼 · 응답 요약</p>
        <h2 className="mt-1 break-words text-xl font-bold sm:text-3xl">{content.prompt}</h2>
        <div className="mt-4 flex flex-wrap items-stretch gap-3">
          <div className="rounded-2xl bg-white px-5 py-3 shadow-sm"><p className="text-xs text-mute">제출</p><p className="text-3xl font-bold tabular-nums" aria-live="polite">{s.count}<span className="ml-1 text-base font-medium text-mute">명</span></p></div>
          {s.quizTotal > 0 && <div className="rounded-2xl bg-white px-5 py-3 shadow-sm"><p className="text-xs text-mute">퀴즈 평균</p><p className="text-3xl font-bold tabular-nums">{s.average ?? "–"}<span className="ml-1 text-base font-medium text-mute">/ {s.quizTotal}점</span></p></div>}
          {s.quizTotal > 0 && <div className="flex min-w-48 flex-1 flex-col rounded-2xl bg-white px-5 py-3 shadow-sm"><p className="text-xs text-mute">점수 분포</p>
            <div className="mt-1 flex flex-1 items-end gap-2">{s.distribution.map((c, k) => { const m = Math.max(1, ...s.distribution); return <div key={k} className="flex flex-1 flex-col items-center gap-0.5"><span className="text-[11px] tabular-nums text-ink-soft">{c || ""}</span><div className="w-full rounded-t" style={{ height: `${Math.max(3, c / m * 36)}px`, background: k === s.quizTotal ? RIGHT : "#cdbfae" }} /><span className="text-[11px] text-mute">{k}점</span></div>; })}</div></div>}
          {s.quizTotal > 0 && <button type="button" onClick={() => liveClient(sessionId).send({ action: "patch", partial: { revealAnswer: !reveal } })} className={`self-center rounded-full px-5 py-2.5 text-sm font-semibold ${reveal ? "border border-line bg-white text-ink-soft" : "bg-ink text-white"}`}>{reveal ? "정답 숨기기" : "정답 공개"}</button>}
        </div>
      </header>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-8">
        {content.items.map((it, i) => <SummaryCard key={i} n={i + 1} item={it} sum={s.items[i]} total={s.count} reveal={reveal} opened={opened} onOpen={setOpened} />)}
        <p className="pb-2 text-center text-xs text-mute">학생은 이 장에서 각자 풀고 제출해요. 다시 내면 앞의 답이 바뀌어요.{quiz && !reveal ? " 정답은 「정답 공개」를 누르기 전까지 학생에게 보이지 않아요." : ""}</p>
      </div>
    </section>;
  }

  const showForm = !mine || editing;
  const score = reveal ? formScore(content, mine?.answers) : null;
  return <section aria-label="복습폼" className="flex h-full min-h-80 min-w-0 flex-col rounded-xl bg-[#faf7f2] text-ink">
    <header className="border-b border-line px-5 pb-4 pt-5 sm:px-8">
      <p className="text-xs font-semibold tracking-wide text-mocha">📝 복습폼 · 혼자 풀고 제출해요</p>
      <h2 className="mt-1 break-words text-xl font-bold sm:text-3xl">{content.prompt}</h2>
      <p className="mt-2 text-sm text-ink-soft">문항 {content.items.length}개 · 🔒 표시는 강사님만 봐요. 다른 사람의 답은 보이지 않아요.</p>
    </header>
    <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8">
      {!showForm && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#cfe3d6] bg-[#eef6f0] px-5 py-4">
        <span className="text-2xl">✅</span>
        <div className="flex-1"><p className="font-semibold text-[#2f6e44]">제출했어요</p><p className="text-sm text-ink-soft">{score ? `퀴즈 ${score.total}문항 중 ${score.right}문항을 맞혔어요.` : quiz ? "정답은 강사님이 공개하면 여기에 표시돼요." : "고칠 게 있으면 다시 내도 돼요."}</p></div>
        {!reveal && <button type="button" onClick={() => { setEditing(true); setMessage(""); }} className="rounded-full border border-line bg-white px-4 py-2 text-sm text-ink-soft">답 고치기</button>}
      </div>}
      <form id={`form-${content.id}`} className="space-y-4" onSubmit={async e => {
        e.preventDefault(); if (busy || !responderId) return; setBusy(true); setMessage("");
        try { await liveClient(sessionId).send({ action: "surveyRespond", slideId: content.id, responderId, answers }); setDraft(null); setEditing(false); }
        catch (err) { setMessage(err instanceof Error ? err.message : "제출하지 못했어요."); } finally { setBusy(false); }
      }}>
        <fieldset disabled={busy || !showForm} className="space-y-4">
          {content.items.map((it, i) => {
            const v = answers[i];
            return <article key={i} className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              <ItemHead n={i + 1} item={it} />
              <div className="mt-4 pl-10">
                {it.kind === "choice" && <div className="grid gap-2 sm:grid-cols-2">{it.o.map((label, k) => {
                  const picked = v === k; const right = reveal && it.a === k; const wrong = reveal && picked && it.a !== undefined && it.a !== k;
                  return <button key={k} type="button" aria-pressed={picked} onClick={() => set(i, picked ? null : k)}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors sm:text-base ${right ? "border-[#3f8f5a] bg-[#eef6f0]" : wrong ? "border-[#c96a6a] bg-[#fbeeee]" : picked ? "border-ink bg-[#f3efe9]" : "border-line hover:border-line-strong hover:bg-[#faf7f2]"}`}>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${picked ? "border-ink" : "border-line-strong"}`}>{picked && <span className="h-2.5 w-2.5 rounded-full bg-ink" />}</span>
                    <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>{right && <span className="text-xs font-bold text-[#2f6e44]">정답</span>}
                  </button>; })}</div>}
                {it.kind === "scale" && <div>
                  <div className="flex flex-wrap gap-1.5">{Array.from({ length: it.max }, (_, k) => k + 1).map(k => <button key={k} type="button" aria-pressed={v === k} onClick={() => set(i, v === k ? null : k)} className={`h-11 min-w-11 flex-1 rounded-xl border text-sm font-semibold tabular-nums transition-colors ${v === k ? "border-[#795442] bg-[#795442] text-white" : "border-line bg-white text-ink-soft hover:bg-[#f3ece2]"}`}>{k}</button>)}</div>
                  <div className="mt-1.5 flex justify-between text-xs text-mute"><span>← {it.low}</span><span>{it.high} →</span></div>
                </div>}
                {it.kind === "text" && <label className="block"><textarea value={typeof v === "string" ? v : ""} onChange={e => set(i, e.target.value)} maxLength={500} rows={3} placeholder={it.private ? "강사님만 보는 칸이에요. 편하게 적어 주세요." : "생각나는 대로 편하게 적어 주세요."} className="w-full resize-y rounded-xl border border-line-strong bg-white p-3 text-sm sm:text-base" /><span className="text-xs text-mute">{typeof v === "string" ? v.length : 0}/500자{it.private ? " · 🔒 강사님만 봐요" : ""}</span></label>}
              </div>
            </article>;
          })}
        </fieldset>
      </form>
    </div>
    {showForm && <footer className="flex flex-wrap items-center gap-3 border-t border-line bg-white/80 px-5 py-3 backdrop-blur sm:px-8">
      <div className="min-w-40 flex-1"><div className="flex justify-between text-xs text-ink-soft"><span>답한 문항</span><span className="tabular-nums">{done} / {content.items.length}</span></div>
        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#efece7]"><div className="h-full rounded-full bg-ink transition-[width] duration-300" style={{ width: `${pct(done, content.items.length)}%` }} /></div></div>
      {message && <p role="alert" className="text-sm text-rosetan">{message}</p>}
      {editing && <button type="button" onClick={() => { setEditing(false); setDraft(null); }} className="rounded-full border border-line px-4 py-2.5 text-sm">취소</button>}
      <button type="submit" form={`form-${content.id}`} disabled={busy || !responderId || !done || reveal} className="rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-40">{busy ? "제출 중…" : mine ? "다시 제출" : "제출"}</button>
    </footer>}
  </section>;
}
