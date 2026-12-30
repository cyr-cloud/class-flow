// 강사 차시 화면의 「사후 설문」 칸: 설정과 받은 답 (CLS-117). 답은 RLS로 이 수업을 관리하는 사람만 읽는다
import type { SupabaseClient } from '@supabase/supabase-js';
import { seoulText, toSeoulInput } from '@/lib/course/daySurvey';
import { SurveyPreview } from '@/app/courses/[slug]/d/[day]/SurveyForm';
import { CopyNewsEmails } from './CopyNewsEmails';
import { DayOpenButtons } from './DayOpenButtons';
import { SurveySettings } from './SurveySettings';

type Setting = { enabled: boolean; deck_open: boolean; guide_open: boolean; guide_from: string | null; guide_to: string | null; survey_from: string | null; survey_to: string | null; open_lessons: number[]; ask_contact: boolean };
type Answer = { id: string; created_at: string; rating: number; helpful: string; improve: string; next_topic: string; email: string | null; news: boolean | null; tool_rating: number | null; wish: string; mailed_at: string | null };

export async function DaySurvey({ client, slug, day }: { client: SupabaseClient; slug: string; day: { id: string; day: string } }) {
  const [{ data: s }, { data: a }] = await Promise.all([
    client.from('class_day_surveys').select('enabled, deck_open, guide_open, guide_from, guide_to, survey_from, survey_to, open_lessons, ask_contact').eq('day_id', day.id).maybeSingle(),
    client.from('class_day_survey_answers').select('id, created_at, rating, helpful, improve, next_topic, email, news, mailed_at, tool_rating, wish').eq('day_id', day.id).order('created_at', { ascending: false }).limit(1000),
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
  const texts = [['가장 도움이 된 내용', 'helpful'], ['아쉬웠던 점', 'improve'], ['듣고 싶은 주제', 'next_topic'], ['클래스플로우에 있으면 좋겠는 기능', 'wish']] as const;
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
        {answers.length === 0 ? <p className="mt-2 text-sm text-mute">아직 받은 답이 없어요.</p> : (
          <>
            <ul className="mt-3 grid gap-1 text-xs text-ink-soft">
              {Array.from({ length: 10 }, (_, i) => 10 - i).map((n) => {
                const c = answers.filter((x) => x.rating === n).length;
                return <li key={n} className="flex items-center gap-2"><span className="w-8 text-right tabular-nums">{n}점</span><span className="h-2.5 flex-1 overflow-hidden rounded-full bg-cream"><span className="block h-full bg-mocha" style={{ width: `${(c / answers.length) * 100}%` }} /></span><span className="w-8 tabular-nums">{c}명</span></li>;
              })}
            </ul>
            {set?.ask_contact && <CopyNewsEmails emails={[...new Set(answers.filter((x) => x.news && x.email).map((x) => x.email!))]} />}
            <ol className="mt-4 divide-y divide-line">
              {answers.map((x) => (
                <li key={x.id} className="py-3 text-sm">
                  <p className="font-semibold text-ink">{x.rating}점{x.tool_rating ? `, 클래스플로우 ${x.tool_rating}점` : ''} <span className="ml-1 text-xs font-normal text-mute">{seoulText(x.created_at)}</span></p>
                  {x.email && <p className="mt-1 break-all text-xs text-mute">{x.email}, 소식 {x.news ? '받기' : '안 받기'}, 안내 메일 {x.mailed_at ? '보냄' : '안 보냄'}</p>}
                  {texts.map(([label, k]) => x[k] && <p key={k} className="mt-1 whitespace-pre-line break-words text-ink-soft"><b className="font-medium text-ink">{label}:</b> {x[k]}</p>)}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
    </section>
    </>
  );
}
