'use client';
// 산출물 여섯 단계를 길처럼 보여 주고, 누른 단계의 문서만 편다 (CLS-21). 다른 단계로 가도 쓰던 글이 남게 숨기기만 한다.
import { useState, type ReactNode } from 'react';

export interface Stage { title: string; art: string; done: number; total: number; panel: ReactNode }

export default function StagePath({ stages, start }: { stages: Stage[]; start: number }) {
  const [at, setAt] = useState(start);
  return (
    <>
      <div role="tablist" aria-label="산출물 단계" className="mt-4 grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6">
        {stages.map((s, i) => {
          const on = i === at, full = s.done === s.total;
          return (
            <button key={s.title} type="button" role="tab" id={`stage-${i}`} aria-selected={on} aria-controls={`stage-panel-${i}`} onClick={() => setAt(i)} className="group relative flex flex-col items-center text-center">
              {i > 0 && <span aria-hidden className={`absolute right-1/2 top-10 -z-0 w-full border-t-2 border-dashed border-line-strong ${i % 3 === 0 ? 'hidden sm:block' : ''}`} />}
              <span className={`relative z-10 grid h-20 w-20 place-items-center rounded-full border-2 transition ${on ? 'border-mocha bg-mocha-tint shadow-md' : 'border-line-strong bg-paper group-hover:border-mocha'}`}>
                <img src={s.art} alt="" width={160} height={160} className="h-14 w-14 object-contain" />
                {full && <span aria-hidden className="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-tendril text-xs font-bold text-white">✓</span>}
              </span>
              <span className={`mt-2 break-keep text-sm ${on ? 'font-bold text-ink' : 'font-medium text-ink-soft'}`}>{i + 1}. {s.title}</span>
              <span className="text-xs tabular-nums text-mute">{s.done}/{s.total}</span>
            </button>
          );
        })}
      </div>
      {stages.map((s, i) => <div key={s.title} role="tabpanel" id={`stage-panel-${i}`} aria-labelledby={`stage-${i}`} hidden={i !== at} className="mt-5 rounded-3xl bg-gardenia p-3 sm:p-4">{s.panel}</div>)}
    </>
  );
}
