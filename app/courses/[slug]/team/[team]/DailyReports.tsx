'use client';
// 일일 보고서와 강사 피드백을 달력 또는 목록으로 보기 (CLS-21c). 날짜나 보기를 바꿔도 쓰던 글이 남게, 한 번 연 날은 숨기기만 한다.
import { useState } from 'react';
import { monthCells, shiftMonth } from '@/lib/course/calendar';
import { FEEDBACK_TEMPLATE, type TeamDocState } from '@/lib/course/teamPages';
import { TeamDocCard } from './TeamDocs';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];
const dayTitle = (d: string) => `${Number(d.slice(5, 7))}월 ${Number(d.slice(8))}일 (${WEEK[new Date(`${d}T00:00:00Z`).getUTCDay()]})`;
const main = 'rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white hover:bg-mocha-deep';
const step = 'grid h-9 w-9 place-items-center rounded-full border border-line-strong bg-paper text-ink hover:border-mocha hover:text-mocha';

export interface TeamDay { day: string; report: TeamDocState | null; feedback: TeamDocState | null }

export default function DailyReports({ team, canEdit, canFeedback, today, from, to, days, template }: {
  team: string; canEdit: boolean; canFeedback: boolean; today: string; /** 프로젝트 기간 */ from: string; to: string; days: TeamDay[]; template: string;
}) {
  const [view, setView] = useState<'calendar' | 'list'>('calendar');
  const [pick, setPick] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [opened, setOpened] = useState<string[]>([today]);
  const [started, setStarted] = useState<string[]>([]);
  const byDay = new Map(days.map((d) => [d.day, d]));
  const has = (doc: TeamDocState | null | undefined) => !!doc && doc.version > 0;
  const show = (key: string) => started.includes(key);
  const go = (day: string) => { setPick(day); setMonth(day.slice(0, 7)); setOpened((v) => (v.includes(day) ? v : [...v, day])); };
  const all = [...new Set([...days.map((d) => d.day), ...opened])].sort().reverse();
  const filled = (day: string) => has(byDay.get(day)?.report) || has(byDay.get(day)?.feedback) || show(`daily:${day}`) || show(`feedback:${day}`);
  const tab = (v: typeof view, label: string) => <button type="button" aria-pressed={view === v} onClick={() => setView(v)} className={`rounded-full px-4 py-1.5 text-sm font-semibold ${view === v ? 'bg-ink text-white' : 'text-ink-soft hover:text-ink'}`}>{label}</button>;
  return (
    <div className="mt-4">
      <div role="group" aria-label="보는 방식" className="inline-flex rounded-full border border-line-strong bg-paper p-1">{tab('calendar', '달력')}{tab('list', '목록')}</div>

      {view === 'calendar' && (
        <div className="mt-3 rounded-3xl border border-line-strong bg-paper p-3 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <button type="button" aria-label="앞 달" onClick={() => setMonth(shiftMonth(month, -1))} className={step}>‹</button>
            <p aria-live="polite" className="text-lg font-bold text-ink">{Number(month.slice(0, 4))}년 {Number(month.slice(5))}월</p>
            <button type="button" aria-label="다음 달" onClick={() => setMonth(shiftMonth(month, 1))} className={step}>›</button>
          </div>
          <div className="mt-3 grid grid-cols-7 gap-1 sm:gap-1.5">
            {WEEK.map((w, i) => <div key={w} className={`py-1 text-center text-xs font-semibold sm:text-sm ${i === 0 ? 'text-rosetan-deep' : 'text-mute'}`}>{w}</div>)}
            {monthCells(month).map((day, i) => {
              if (!day) return <div key={`e${i}`} />;
              const d = byDay.get(day), r = has(d?.report), f = has(d?.feedback), inside = from <= day && day <= to;
              return (
                <button key={day} type="button" aria-pressed={day === pick} aria-current={day === today ? 'date' : undefined} onClick={() => go(day)}
                  aria-label={`${dayTitle(day)}${r ? ', 보고서 있음' : ''}${f ? ', 강사 피드백 있음' : ''}`}
                  className={`flex min-h-14 flex-col items-stretch gap-1 rounded-xl border-2 p-1 text-left transition-colors sm:min-h-20 sm:p-1.5 ${day === pick ? 'border-mocha' : 'border-transparent hover:border-line-strong'} ${inside ? 'bg-cream' : ''}`}>
                  <span className={`grid h-6 min-w-6 place-items-center self-start rounded-full px-1 text-xs tabular-nums sm:text-sm ${day === today ? 'bg-mocha font-bold text-white' : inside ? 'font-semibold text-ink' : 'text-mute'}`}>{Number(day.slice(8))}</span>
                  {r && <span className="truncate rounded-md bg-tendril-tint px-1 text-center text-xs font-semibold text-tendril-deep sm:text-left"><span aria-hidden>📝</span><span className="hidden sm:inline"> {d?.report?.by}</span></span>}
                  {f && <span className="truncate rounded-md bg-mocha-tint px-1 text-center text-xs font-semibold text-mocha-deep sm:text-left"><span aria-hidden>💬</span><span className="hidden sm:inline"> 피드백</span></span>}
                </button>
              );
            })}
          </div>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-mute"><span>📝 일일 보고서</span><span>💬 강사 피드백</span><span className="inline-flex items-center gap-1"><span aria-hidden className="h-3 w-3 rounded border border-line-strong bg-cream" />프로젝트 기간</span></p>
        </div>
      )}

      {view === 'list' && !all.some(filled) && <div className="mt-3 flex items-center gap-4 rounded-2xl border border-dashed border-line-strong bg-paper px-5 py-4"><img src="/ui/team/empty.webp" alt="" width={160} height={160} className="h-16 w-16 object-contain" /><p className="text-sm text-ink-soft">아직 쓴 보고서가 없어요. 달력에서 오늘을 눌러 시작해 보세요.</p></div>}

      <div className="mt-3 grid gap-3">
        {all.map((day) => {
          const d = byDay.get(day), r = has(d?.report) || show(`daily:${day}`), f = has(d?.feedback) || show(`feedback:${day}`);
          const begin = (key: string) => setStarted((v) => [...v, key]);
          return (
            <section key={day} data-day={day} aria-label={dayTitle(day)} hidden={view === 'calendar' ? day !== pick : !filled(day)} className="rounded-3xl bg-gardenia p-3 sm:p-4">
              <h3 className="px-1 font-bold text-ink">{dayTitle(day)}{day === today && <span className="ml-2 text-sm font-semibold text-mocha">오늘</span>}</h3>
              <div className="mt-2 grid gap-2">
                {r ? <TeamDocCard team={team} canEdit={canEdit} docKey={`daily:${day}`} title="일일 보고서" doc={d?.report ?? null} template={template} startOpen startEdit={show(`daily:${day}`)} />
                  : <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-line-strong bg-paper px-4 py-3">
                      <p className="text-sm text-ink-soft">{d?.report?.editing ? `${d.report.editing} 쓰는 중이에요.` : '아직 쓴 보고서가 없어요.'}</p>
                      {canEdit && <button type="button" onClick={() => begin(`daily:${day}`)} className={main}>{day === today ? '오늘 보고서 쓰기' : '이 날 보고서 쓰기'}</button>}
                    </div>}
                {f ? <TeamDocCard team={team} canEdit={canFeedback} docKey={`feedback:${day}`} title="강사 피드백" doc={d?.feedback ?? null} template={FEEDBACK_TEMPLATE} startOpen startEdit={show(`feedback:${day}`)} />
                  : canFeedback && <button type="button" onClick={() => begin(`feedback:${day}`)} className="justify-self-start rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">💬 강사 피드백 쓰기</button>}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
