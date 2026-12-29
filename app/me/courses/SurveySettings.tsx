'use client';
// 차시 사후 설문 설정 (CLS-117)
import { useActionState, useState } from 'react';
import { saveDaySurvey, type DayFormState } from './dayActions';

export type SurveyInputs = { enabled: boolean; guide_from: string; guide_to: string; survey_from: string; survey_to: string; open_lessons: string };
const input = 'mt-1.5 w-full rounded-xl border border-line-strong bg-paper px-3.5 py-2.5 text-sm text-ink outline-none focus:border-mocha';

export function SurveySettings({ slug, day, initial }: { slug: string; day: string; initial: SurveyInputs }) {
  const [state, action, pending] = useActionState<DayFormState, FormData>(saveDaySurvey, {});
  const [v, setV] = useState(initial);
  const time = (name: 'guide_from' | 'guide_to' | 'survey_from' | 'survey_to', label: string) => (
    <label className="block text-sm font-medium text-ink">{label}
      <input type="datetime-local" name={name} required value={v[name]} onChange={(e) => setV({ ...v, [name]: e.target.value })} className={input} />
    </label>
  );
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="day" value={day} />
      <label className="flex items-center gap-2 text-sm font-semibold text-ink">
        <input type="checkbox" name="enabled" checked={v.enabled} onChange={(e) => setV({ ...v, enabled: e.target.checked })} className="h-4 w-4 accent-[#a47864]" />
        사후 설문 받고, 보낸 사람에게만 자료 열기
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        {time('guide_from', '수업 자료 여는 시간')}
        {time('guide_to', '수업 자료 닫는 시간')}
        {time('survey_from', '설문 여는 시간')}
        {time('survey_to', '설문 닫는 시간')}
      </div>
      <label className="block text-sm font-medium text-ink">늘 열어 둘 실습 번호
        <input name="open_lessons" value={v.open_lessons} onChange={(e) => setV({ ...v, open_lessons: e.target.value })} placeholder="예: 1" className={input} />
        <span className="mt-1 block text-xs font-normal text-mute">미리 해 와야 하는 가이드가 있으면 실습 목록에 보이는 번호를 쉼표로 적어요. 비워도 돼요.</span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep disabled:opacity-50">{pending ? '저장하는 중…' : '설문 설정 저장'}</button>
        {state.message && <p role="status" className={`text-sm ${state.saved ? 'text-tendril' : 'text-mocha-deep'}`}>{state.message}</p>}
      </div>
    </form>
  );
}
