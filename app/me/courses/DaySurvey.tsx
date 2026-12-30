// 강사 차시 화면의 「사후 설문」 칸: 설정과 받은 답 (CLS-117). 답은 RLS로 이 수업을 관리하는 사람만 읽는다
import Link from 'next/link';
import type { SupabaseClient } from '@supabase/supabase-js';
import { toSeoulInput } from '@/lib/course/daySurvey';
import { SurveyPreview } from '@/app/courses/[slug]/d/[day]/SurveyForm';
import { DayOpenButtons } from './DayOpenButtons';
import { SurveySettings } from './SurveySettings';

type Setting = { enabled: boolean; deck_open: boolean; guide_open: boolean; guide_from: string | null; guide_to: string | null; survey_from: string | null; survey_to: string | null; open_lessons: number[]; ask_contact: boolean };
type Answer = { rating: number };

export async function DaySurvey({ client, slug, day }: { client: SupabaseClient; slug: string; day: { id: string; day: string } }) {
  const [{ data: s }, { data: a }] = await Promise.all([
    client.from('class_day_surveys').select('enabled, deck_open, guide_open, guide_from, guide_to, survey_from, survey_to, open_lessons, ask_contact').eq('day_id', day.id).maybeSingle(),
    client.from('class_day_survey_answers').select('rating').eq('day_id', day.id).limit(1000),
  ]);
  const set = s as Setting | null;
  const answers = (a as Answer[] | null) ?? [];
  const later = new Date(Date.parse(`${day.day}T00:00:00Z`) + 14 * 86400_000).toISOString().slice(0, 10);
  const at = (saved: string | null | undefined, fallback: string) => (saved ? toSeoulInput(saved) : fallback);
  const initial = {
    enabled: set?.enabled ?? false, open_lessons: set?.open_lessons.join(', ') ?? '',
    guide_from: at(set?.guide_from, `${day.day}T19:00`), guide_to: at(set?.guide_to, `${day.day}T22:00`),
    survey_from: at(set?.survey_from, `${day.day}T20:30`), survey_to: at(set?.survey_to, `${later}T23:59`),
  };
  const avg = answers.length ? answers.reduce((n, x) => n + x.rating, 0) / answers.length : 0;
  return (
    <>
    <DayOpenButtons slug={slug} day={day.day} deck={set?.deck_open ?? true} guide={set?.guide_open ?? true} survey={set?.enabled ?? false} />
    <section id="survey" aria-labelledby="survey-title" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-5">
      <h2 id="survey-title" className="text-sm font-bold text-ink">📮 사후 설문</h2>
      <p className="mt-1 mb-4 text-sm text-ink-soft">설문을 켜면 교안과 실습가이드가 잠겨서 수업 시간과 설문을 보낸 사람에게만 열려요. 나중에 모두에게 열고 싶으면 위 공개 버튼을 켜세요.</p>
      <SurveySettings key={JSON.stringify(initial)} slug={slug} day={day.day} initial={initial} />
      <div className="mt-6"><SurveyPreview when="눌러서 학생에게 보일 문항을 확인해요" contact={set?.ask_contact} /></div>
      <div className="mt-6 border-t border-line pt-4">
        <h3 className="text-sm font-bold text-ink">받은 답 {answers.length}개{answers.length > 0 && <span className="ml-2 text-mocha">평균 {avg.toFixed(1)}점</span>}</h3>
        <Link href={`/me/courses/${slug}/d/${day.day}/survey`} className="mt-3 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">받은 답 보기 →</Link>
      </div>
    </section>
    </>
  );
}
