'use client';
import { useMemo, useState, useTransition } from 'react';
import { QUIZ_STATUS, type QuizQuestion, type QuizStatus } from '@/lib/quiz/model';
import { importQuiz, quizAgain, setQuiz } from './actions';

const BUTTON = 'rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha disabled:opacity-40';
const STATUSES = Object.keys(QUIZ_STATUS) as QuizStatus[];

export default function QuizAdmin({ list }: { list: QuizQuestion[] }) {
  const [show, setShow] = useState<QuizStatus>(list.some((q) => q.status === 'draft') ? 'draft' : 'on');
  const [find, setFind] = useState('');
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [message, setMessage] = useState('');
  const [busy, start] = useTransition();
  const count = (s: QuizStatus) => list.filter((q) => q.status === s).length;
  const seen = useMemo(() => list.filter((q) => q.status === show && (!find.trim() || `${q.id} ${q.question} ${q.options.join(' ')}`.includes(find.trim()))), [list, show, find]);
  const chosen = seen.filter((q) => picked.has(q.id)).map((q) => q.id);
  const run = (job: () => Promise<{ ok: boolean; message: string }>) => start(async () => { const r = await job(); setMessage(r.message); if (r.ok) setPicked(new Set()); });

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line-strong bg-paper px-5 py-4">
        <label className="text-sm font-medium text-ink">문제 파일(CSV) 넣기
          <input type="file" accept=".csv,text/csv" disabled={busy} className="mt-1 block text-sm font-normal text-ink-soft" onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) run(async () => importQuiz(await f.text()));
          }} />
        </label>
        <button type="button" disabled={busy} className={`${BUTTON} ml-auto`} onClick={() => run(quizAgain)}>내 오늘 퀴즈 다시 풀기(확인용)</button>
        <p role="status" aria-live="polite" className="w-full text-sm text-mocha-deep empty:hidden">{busy ? '처리하는 중…' : message}</p>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {STATUSES.map((s) => (
          <button key={s} type="button" aria-pressed={show === s} onClick={() => { setShow(s); setPicked(new Set()); }} className={`rounded-full px-4 py-2 text-sm font-medium ${show === s ? 'bg-ink text-white' : 'border border-line-strong text-ink hover:border-mocha'}`}>{QUIZ_STATUS[s]} {count(s)}</button>
        ))}
        <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="문제 찾기" aria-label="문제 찾기" className="ml-auto w-44 rounded-xl border border-line-strong bg-paper px-3 py-2 text-sm" />
      </div>
      <div className="sticky top-14 z-10 mt-3 flex flex-wrap items-center gap-2 bg-cream py-2">
        <label className="flex items-center gap-2 text-sm text-ink"><input type="checkbox" className="h-4 w-4 accent-mocha" checked={seen.length > 0 && chosen.length === seen.length} onChange={(e) => setPicked(new Set(e.target.checked ? seen.map((q) => q.id) : []))} />보이는 것 모두 ({chosen.length}/{seen.length})</label>
        {show !== 'on' && <button type="button" disabled={busy || !chosen.length} className="rounded-full bg-mocha px-4 py-2 text-sm font-bold text-white disabled:opacity-40" onClick={() => run(() => setQuiz(chosen, 'on'))}>켜기</button>}
        {show !== 'off' && <button type="button" disabled={busy || !chosen.length} className={BUTTON} onClick={() => run(() => setQuiz(chosen, 'off'))}>내리기</button>}
      </div>

      {seen.length === 0 && <p className="mt-6 text-sm text-mute">여기에는 문제가 없어요.</p>}
      <ul className="mt-2 grid gap-3">
        {seen.map((q) => (
          <li key={q.id} className="rounded-2xl border border-line-strong bg-paper px-5 py-4">
            <label className="flex items-start gap-3">
              <input type="checkbox" className="mt-1.5 h-4 w-4 shrink-0 accent-mocha" checked={picked.has(q.id)} onChange={(e) => setPicked((p) => { const n = new Set(p); if (e.target.checked) n.add(q.id); else n.delete(q.id); return n; })} />
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-mute">{q.id} · {q.kind}{q.source && ` · ${q.source}`}{q.until && ` · ${q.until}까지`}</span>
                <span className="mt-1 block whitespace-pre-line break-words font-semibold text-ink">{q.question}</span>
              </span>
            </label>
            <ol className="mt-2 grid gap-1 pl-7 text-sm text-ink-soft sm:grid-cols-2">
              {q.options.map((o, i) => <li key={i} className={`break-words ${q.answer === i + 1 ? 'font-bold text-[#55703f]' : ''}`}>{'①②③④'[i]} {o}{q.answer === i + 1 && ' ✓'}</li>)}
            </ol>
            {q.why && <p className="mt-2 pl-7 text-xs text-mute">{q.why}</p>}
          </li>
        ))}
      </ul>
    </>
  );
}
