// 설문 결과 그래프와 글 모음. 학생이 보는 사전 설문(CLS-130)과 강사가 보는 받은 답(CLS-134)이 같이 쓴다
import type { CountRow } from '@/lib/course/preSurvey';

export const surveyCard = 'rounded-2xl border border-line-strong bg-paper px-5 py-5';

export function Bars({ rows }: { rows: CountRow[] }) {
  const max = Math.max(1, ...rows.map(([, n]) => n));
  return (
    <ul className="mt-4 grid gap-2.5">
      {rows.map(([label, n]) => (
        <li key={label} className="grid grid-cols-[7.5rem_1fr_3rem] items-center gap-3 text-sm">
          <span className="text-ink-soft">{label}</span>
          <span className="h-5 overflow-hidden rounded-full bg-cream"><span className="block h-full rounded-full bg-mocha" style={{ width: `${(n / max) * 100}%` }} /></span>
          <span className="font-semibold tabular-nums text-ink">{n}명</span>
        </li>
      ))}
    </ul>
  );
}

export function Words({ title, list }: { title: string; list: string[] }) {
  if (list.length === 0) return null;
  return (
    <section>
      <h2 className="text-lg font-bold text-ink">{title} <span className="text-sm font-normal text-mute">{list.length}개</span></h2>
      <ul className="mt-3 columns-1 gap-3 sm:columns-2">
        {list.map((t, i) => <li key={i} className="mb-3 break-inside-avoid whitespace-pre-line break-words rounded-2xl border border-line bg-cream px-4 py-3 text-ink">{t}</li>)}
      </ul>
    </section>
  );
}
