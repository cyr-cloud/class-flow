'use client';
// 설문 받은 답: 모아 보기 / 한 명씩 보기 (CLS-140, 2026-12-31 사용자 「모아보기랑 한명씩 보기 탭 별도로 추가하는게 나을듯」)
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

export interface Person {
  id: string; at: string; rating: number; toolRating: number | null;
  contact: string | null;
  texts: { label: string; text: string }[];
}

const TABS = [['all', '모아 보기'], ['each', '한 명씩 보기']] as const;

export function SurveyTabs({ all, people }: { all: ReactNode; people: Person[] }) {
  const [tab, setTab] = useState<'all' | 'each'>('all');
  const bar = useRef<HTMLDivElement>(null);
  function move(e: KeyboardEvent) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setTab((t) => (t === 'all' ? 'each' : 'all'));
    bar.current?.querySelector<HTMLButtonElement>('[aria-selected=false]')?.focus();
  }
  return (
    <>
      <div ref={bar} role="tablist" aria-label="설문 답 보는 방법" onKeyDown={move} className="mt-6 flex gap-6 border-b border-line-strong">
        {TABS.map(([id, name]) => (
          <button key={id} type="button" role="tab" id={`survey-tab-${id}`} aria-controls={`survey-${id}`} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}
            className={`-mb-px border-b-[3px] px-1 pb-3 pt-1 text-base font-bold ${tab === id ? 'border-mocha text-ink' : 'border-transparent text-mute hover:text-ink'}`}>{name}</button>
        ))}
      </div>
      <div role="tabpanel" id="survey-all" aria-labelledby="survey-tab-all" hidden={tab !== 'all'}>{all}</div>
      <div role="tabpanel" id="survey-each" aria-labelledby="survey-tab-each" hidden={tab !== 'each'}><Each people={people} /></div>
    </>
  );
}

function Each({ people }: { people: Person[] }) {
  const [i, setI] = useState(0);
  const p = people[Math.min(i, people.length - 1)];
  const go = 'rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha disabled:pointer-events-none disabled:opacity-35';
  return (
    <div className="mt-6 grid items-start gap-5 lg:grid-cols-[15rem_1fr]">
      <ol aria-label="답한 사람" className="hidden max-h-[70vh] overflow-y-auto rounded-2xl border border-line-strong bg-paper p-2 lg:block">
        {people.map((x, n) => (
          <li key={x.id}>
            <button type="button" aria-current={n === i} onClick={() => setI(n)} className={`flex w-full items-baseline gap-2 rounded-xl px-3 py-2.5 text-left ${n === i ? 'bg-gardenia font-bold text-ink' : 'text-ink-soft hover:bg-cream'}`}>
              <span className="tabular-nums">{n + 1}번째</span>
              <span className="ml-auto text-sm tabular-nums">{x.rating}점</span>
            </button>
          </li>
        ))}
      </ol>
      <article className="min-w-0 rounded-2xl border border-line-strong bg-paper px-5 py-5 sm:px-7 sm:py-6">
        <header className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
          <h2 className="mr-auto text-lg font-bold text-ink">{i + 1}번째 답 <span className="font-normal tabular-nums text-mute">/ {people.length}</span></h2>
          <button type="button" className={go} disabled={i === 0} onClick={() => setI(i - 1)}>← 이전</button>
          <button type="button" className={go} disabled={i >= people.length - 1} onClick={() => setI(i + 1)}>다음 →</button>
        </header>
        <div aria-live="polite">
          <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
            <div><dt className="text-sm text-mute">수업</dt><dd className="text-3xl font-bold tabular-nums text-mocha">{p.rating}<span className="text-base font-normal text-mute"> / 10</span></dd></div>
            {p.toolRating !== null && <div><dt className="text-sm text-mute">클래스플로우</dt><dd className="text-3xl font-bold tabular-nums text-mocha">{p.toolRating}<span className="text-base font-normal text-mute"> / 10</span></dd></div>}
          </dl>
          <dl className="mt-6 grid gap-6">
            {p.texts.map((t) => (
              <div key={t.label}>
                <dt className="text-sm font-bold text-mocha-deep">{t.label}</dt>
                <dd className={`mt-1.5 whitespace-pre-line break-words text-[17px] leading-relaxed ${t.text ? 'text-ink' : 'text-mute'}`}>{t.text || '적지 않았어요'}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-7 break-all border-t border-line pt-4 text-sm text-mute">{p.at}{p.contact ? `, ${p.contact}` : ''}</p>
        </div>
      </article>
    </div>
  );
}
