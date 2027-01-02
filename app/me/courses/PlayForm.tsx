'use client';
// 레크레이션 게임 순서와 문제 적기 (CLS-148)
import { useActionState, useState } from 'react';
import { GUIDE, GUIDE_ZONES } from '@/lib/space/guide';
import { KIND, MAX_ITEMS, MAX_ROUNDS, MAX_SIZE, MAX_TEAMS, MULTS, roundsOf, type Mult, type PlayItem, type PlayPlan, type QuizQuestion } from '@/lib/play/model';
import { savePlayPlan, type PlayFormState } from './playActions';

const box = 'w-full rounded-xl border border-line-strong bg-paper px-3 py-2 text-[15px] text-ink focus:border-mocha focus:outline-none';
const small = 'rounded-full border border-line-strong bg-paper px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha disabled:opacity-40';
const blank = (): QuizQuestion => ({ q: '', c: ['', '', '', ''], a: 0, x: 1 });
// 수업과 이어지는 주제 보기. 눌러서 더한다
const TOPICS = ['AI', '새싹', '업스테이지', '프롬프트', '회의', '출근', 'AI에게 맡기고 싶은 일', '챗봇', '팀 프로젝트', '데이터', '발표', '점심 메뉴'];
const swap = <T,>(a: T[], i: number, j: number) => { const b = [...a]; [b[i], b[j]] = [b[j], b[i]]; return b; };

function Times({ x, onPick, label }: { x: Mult; onPick: (x: Mult) => void; label: string }) {
  return <span role="group" aria-label={label} className="inline-flex gap-1">{MULTS.map((m) => <button key={m} type="button" aria-pressed={x === m} onClick={() => onPick(m)} className={`rounded-full border px-2.5 py-1 text-xs font-bold ${x === m ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink-soft'}`}>x{m}</button>)}</span>;
}

export function PlayForm({ slug, day, initial }: { slug: string; day: string; initial: PlayPlan }) {
  const [plan, setPlan] = useState(initial);
  const [open, setOpen] = useState<number | null>(initial.items.length ? null : 0);
  const [state, save, saving] = useActionState<PlayFormState, FormData>(savePlayPlan, {});
  const changed = JSON.stringify(plan) !== JSON.stringify(initial);
  const edit = (i: number, next: Partial<PlayItem>) => setPlan((p) => ({ ...p, items: p.items.map((it, n) => (n === i ? ({ ...it, ...next } as PlayItem) : it)) }));
  const add = (kind: PlayItem['kind']) => {
    const base = { id: `g${Date.now().toString(36)}`, title: KIND[kind].name };
    setPlan((p) => ({ ...p, items: [...p.items, kind === 'quiz' ? { ...base, kind, seconds: 20, questions: [blank()] } : { ...base, kind, seconds: 60, topics: [] }] }));
    setOpen(plan.items.length);
  };
  const guide = plan.guide ?? { title: '', body: '', href: '' };
  const setGuide = (g: Partial<typeof guide>) => setPlan((p) => ({ ...p, guide: { ...guide, ...g } }));
  return (
    <form action={save} className="mt-4 grid gap-4">
      <input type="hidden" name="slug" value={slug} /><input type="hidden" name="day" value={day} />
      <input type="hidden" name="plan" value={JSON.stringify(plan)} />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <label className="flex items-center gap-2 text-sm font-semibold text-ink">팀 수
        <select value={plan.teams} onChange={(e) => setPlan((p) => ({ ...p, teams: Number(e.target.value) }))} className="rounded-xl border border-line-strong bg-paper px-3 py-1.5 font-normal">{Array.from({ length: MAX_TEAMS - 1 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>{n}팀</option>)}</select>
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold text-ink">한 팀 인원
        <select value={plan.size} onChange={(e) => setPlan((p) => ({ ...p, size: Number(e.target.value) }))} className="rounded-xl border border-line-strong bg-paper px-3 py-1.5 font-normal">{Array.from({ length: MAX_SIZE - 1 }, (_, i) => i + 2).map((n) => <option key={n} value={n}>{n}명</option>)}</select>
      </label>
      <p className="text-xs text-mute">인원이 모자란 팀은 텔레파시에 🤖 AI 팀원이 들어가요.</p>
      </div>

      <ol className="grid gap-3">
        {plan.items.map((it, i) => (
          <li key={it.id} className="rounded-2xl border border-line-strong">
            <div className="flex flex-wrap items-center gap-2 px-4 py-3">
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="mr-auto text-left text-[15px] font-bold text-ink hover:text-mocha">{open === i ? '▾' : '▸'} {i + 1}. {KIND[it.kind].icon} {it.title || KIND[it.kind].name} <span className="text-sm font-normal text-mute">{roundsOf(it)}{it.kind === 'quiz' ? '문제' : '판'}, {it.seconds}초</span></button>
              <button type="button" className={small} aria-label="위로" disabled={i === 0} onClick={() => { setPlan((p) => ({ ...p, items: swap(p.items, i, i - 1) })); setOpen(null); }}>↑</button>
              <button type="button" className={small} aria-label="아래로" disabled={i === plan.items.length - 1} onClick={() => { setPlan((p) => ({ ...p, items: swap(p.items, i, i + 1) })); setOpen(null); }}>↓</button>
              <button type="button" className={small} onClick={() => { setPlan((p) => ({ ...p, items: p.items.filter((_, n) => n !== i) })); setOpen(null); }}>빼기</button>
            </div>
            {open === i && (
              <div className="grid gap-4 border-t border-line px-4 py-4">
                <div className="flex flex-wrap gap-3">
                  <label className="min-w-48 flex-1 text-sm font-semibold text-ink">게임 이름<input className={`${box} mt-1 font-normal`} value={it.title} maxLength={40} onChange={(e) => edit(i, { title: e.target.value })} /></label>
                  <label className="text-sm font-semibold text-ink">한 {it.kind === 'quiz' ? '문제' : '판'} 시간<select className={`${box} mt-1 font-normal`} value={it.seconds} onChange={(e) => edit(i, { seconds: Number(e.target.value) })}>{[10, 15, 20, 30, 45, 60, 90, 120].map((n) => <option key={n} value={n}>{n}초</option>)}</select></label>
                </div>
                {it.kind === 'quiz' ? <>
                  {it.questions.map((q, n) => {
                    const set = (v: Partial<QuizQuestion>) => edit(i, { questions: it.questions.map((o, k) => (k === n ? { ...o, ...v } : o)) });
                    return (
                      <fieldset key={n} className="grid gap-2 rounded-xl bg-cream px-4 py-3">
                        <legend className="sr-only">{n + 1}번 문제</legend>
                        <div className="flex flex-wrap items-center gap-2"><b className="mr-auto text-sm text-ink">{n + 1}번</b><Times x={q.x} onPick={(x) => set({ x })} label="점수 배수" /><button type="button" className="text-sm text-mute hover:text-mocha-deep" onClick={() => edit(i, { questions: it.questions.filter((_, k) => k !== n) })}>지우기</button></div>
                        <input className={box} value={q.q} maxLength={160} aria-label={`${n + 1}번 문제`} placeholder="문제" onChange={(e) => set({ q: e.target.value })} />
                        <div className="grid gap-2 sm:grid-cols-2">{q.c.map((c, k) => (
                          <span key={k} className="flex items-center gap-2"><input type="radio" name={`a-${i}-${n}`} className="size-5 shrink-0 accent-[#4d6e36]" checked={q.a === k} onChange={() => set({ a: k })} aria-label={`보기 ${k + 1}을 정답으로`} /><input className={`${box} ${q.a === k ? 'border-[#7d9a63] bg-[#eef4e8]' : ''}`} value={c} maxLength={60} placeholder={`보기 ${k + 1}`} aria-label={`${n + 1}번 보기 ${k + 1}`} onChange={(e) => set({ c: q.c.map((o, m) => (m === k ? e.target.value : o)) })} /></span>
                        ))}</div>
                      </fieldset>
                    );
                  })}
                  <p className="text-xs text-mute">동그라미를 누른 보기가 정답이에요.</p>
                  <button type="button" className={`${small} justify-self-start`} disabled={it.questions.length >= MAX_ROUNDS} onClick={() => edit(i, { questions: [...it.questions, blank()] })}>+ 문제 더하기</button>
                </> : <>
                  {it.topics.map((t, n) => (
                    <div key={n} className="flex items-center gap-2"><b className="w-6 text-sm text-mute">{n + 1}</b><input className={box} value={t.t} maxLength={40} aria-label={`주제 ${n + 1}`} onChange={(e) => edit(i, { topics: it.topics.map((o, k) => (k === n ? { ...o, t: e.target.value } : o)) })} /><Times x={t.x} onPick={(x) => edit(i, { topics: it.topics.map((o, k) => (k === n ? { ...o, x } : o)) })} label="점수 배수" /><button type="button" className="shrink-0 text-sm text-mute hover:text-mocha-deep" onClick={() => edit(i, { topics: it.topics.filter((_, k) => k !== n) })}>지우기</button></div>
                  ))}
                  <div className="flex flex-wrap gap-2"><button type="button" className={small} onClick={() => edit(i, { topics: [...it.topics, { t: '', x: 1 }] })}>+ 직접 쓰기</button>{TOPICS.filter((t) => !it.topics.some((o) => o.t === t)).map((t) => <button key={t} type="button" className="rounded-full bg-gardenia px-3.5 py-1.5 text-sm text-ink hover:bg-mocha-tint" onClick={() => edit(i, { topics: [...it.topics, { t, x: 1 }] })}>+ {t}</button>)}</div>
                </>}
              </div>
            )}
          </li>
        ))}
      </ol>
      {plan.items.length < MAX_ITEMS && <div className="flex flex-wrap gap-2"><button type="button" className={small} onClick={() => add('quiz')}>+ 🙋 팀 퀴즈</button><button type="button" className={small} onClick={() => add('telepathy')}>+ 🔮 팀 텔레파시</button></div>}

      <fieldset className="grid gap-2 rounded-2xl border border-line-strong px-4 py-4">
        <legend className="px-1 text-sm font-bold text-ink">🎁 게임 뒤에 소개할 콘텐츠</legend>
        <select className={box} aria-label="마을 콘텐츠에서 고르기" value="" onChange={(e) => { const [z, n] = e.target.value.split(':'), g = GUIDE[z as keyof typeof GUIDE]?.[Number(n)]; if (g) setGuide({ title: g.name, body: [g.how, g.get && `받는 것: ${g.get}`].filter(Boolean).join('\n'), href: '/space' }); }}>
          <option value="">마을 콘텐츠에서 고르기</option>
          {GUIDE_ZONES.map((z) => <optgroup key={z.id} label={z.label}>{GUIDE[z.id].map((g, n) => <option key={n} value={`${z.id}:${n}`}>{g.name}</option>)}</optgroup>)}
        </select>
        <input className={box} value={guide.title} maxLength={60} aria-label="콘텐츠 이름" placeholder="콘텐츠 이름 (비워 두면 이 화면이 안 나와요)" onChange={(e) => setGuide({ title: e.target.value })} />
        <textarea className={`${box} min-h-24`} value={guide.body} maxLength={600} aria-label="콘텐츠 설명" placeholder="어떻게 하는지 짧게" onChange={(e) => setGuide({ body: e.target.value })} />
        <input className={box} value={guide.href} maxLength={300} aria-label="콘텐츠 링크" placeholder="링크 (예: /space)" onChange={(e) => setGuide({ href: e.target.value })} />
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={saving || !changed} className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep disabled:opacity-40">{saving ? '저장하는 중' : '레크레이션 저장'}</button>
        <p role="status" className={`text-sm ${state.message && !state.saved ? 'font-semibold text-[#b03a2e]' : 'text-ink-soft'}`}>{changed ? state.message && !state.saved ? state.message : '아직 저장하지 않은 내용이 있어요.' : state.message}</p>
      </div>
    </form>
  );
}
