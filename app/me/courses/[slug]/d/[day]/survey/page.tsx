import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Bars, surveyCard, Words } from '@/components/course/SurveyCharts';
import PageContainer from '@/components/PageContainer';
import { parseDate } from '@/lib/course/days';
import { getDay, getManagedCourse } from '@/lib/course/dayStore';
import { realAnswers, scoreRows, seoulText } from '@/lib/course/daySurvey';
import { createUserClient } from '@/lib/supabase/server';
import { CopyNewsEmails } from '../../../../CopyNewsEmails';
import { requireTeacherPage } from '../../../../guard';
import NotTeacher from '../../../../NotTeacher';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '설문 받은 답 — ClassFlow', robots: { index: false } };

type Answer = { id: string; created_at: string; rating: number; tool_rating: number | null; helpful: string; improve: string; next_topic: string; wish: string; email: string | null; news: boolean | null; mailed_at: string | null };

function Score({ title, values }: { title: string; values: number[] }) {
  const { average, rows } = scoreRows(values);
  return (
    <section className={surveyCard}>
      <h2 className="font-bold text-ink">{title}</h2>
      {values.length === 0 ? <p className="mt-3 text-sm text-mute">아직 답이 없어요.</p> : (
        <>
          <p className="mt-2 text-ink-soft"><b className="text-4xl font-bold tabular-nums text-mocha">{average}</b> / 10점, {values.length}명</p>
          <Bars rows={rows} />
        </>
      )}
    </section>
  );
}

/** 강사만 보는 사후 설문 답 (CLS-134, 2026-12-30 사용자 「설문 받은 답 볼수있는 페이지 만들어줘」). 답은 RLS로 이 수업을 관리하는 사람만 읽는다 */
export default async function SurveyAnswersPage({ params }: { params: Promise<{ slug: string; day: string }> }) {
  const { slug, day: raw } = await params;
  const date = parseDate(raw);
  if (!date) notFound();
  if (!(await requireTeacherPage(`/me/courses/${slug}/d/${date}/survey`))) return <NotTeacher />;
  const client = await createUserClient({ readOnly: true });
  const course = await getManagedCourse(client, slug);
  const day = course && await getDay(client, course.id, date);
  if (!course || !day) notFound();
  const { data, error } = await client.from('class_day_survey_answers')
    .select('id, created_at, rating, tool_rating, helpful, improve, next_topic, wish, email, news, mailed_at')
    .eq('day_id', day.id).order('created_at', { ascending: false }).limit(1000);
  const answers = (data as Answer[] | null) ?? [];
  const news = [...new Set(answers.filter((a) => a.news && a.email).map((a) => a.email!))];
  const texts = [['가장 도움이 된 내용', 'helpful'], ['아쉬웠던 점', 'improve'], ['듣고 싶은 주제', 'next_topic'], ['클래스플로우에 있으면 좋겠는 기능', 'wish']] as const;
  const here = `/me/courses/${course.slug}/d/${day.day}`;
  return (
    <PageContainer className="py-12">
      <Link href={here} className="text-sm text-mute hover:text-mocha">← {day.title} 차시 관리</Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">설문 받은 답 <span className="tabular-nums text-mocha">{answers.length}개</span></h1>
        {/* 새 답을 보려면 이 페이지를 다시 읽는다 */}
        <a href={`${here}/survey`} className="ml-auto rounded-full border border-line-strong px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">새로고침</a>
      </div>
      <p className="mt-2 text-sm text-ink-soft">{course.title}. 강사에게만 보여요.</p>
      {error && <p role="alert" className="mt-4 text-sm text-mocha-deep">답을 불러오지 못했어요. 새로고침해 주세요.</p>}
      {answers.length === 0 ? !error && <p className="mt-8 rounded-2xl border border-dashed border-line-strong px-5 py-10 text-center text-ink-soft">아직 받은 답이 없어요.</p> : (
        <>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <Score title="수업은 어떠셨나요?" values={answers.map((a) => a.rating)} />
            <Score title="클래스플로우로 수업한 경험은 어떠셨나요?" values={answers.flatMap((a) => a.tool_rating ?? [])} />
          </div>
          {answers.some((a) => a.email) && <CopyNewsEmails emails={news} />}
          <div className="mt-10 grid gap-10">
            {texts.map(([label, k]) => <Words key={k} title={label} list={realAnswers(answers.map((a) => a[k] ?? ''))} />)}
          </div>
          <section aria-labelledby="each" className="mt-12">
            <h2 id="each" className="text-lg font-bold text-ink">한 사람씩 보기</h2>
            <ol className="mt-3 divide-y divide-line rounded-2xl border border-line-strong bg-paper px-5">
              {answers.map((a) => (
                <li key={a.id} className="py-4">
                  <p className="font-semibold text-ink">수업 {a.rating}점{a.tool_rating ? `, 클래스플로우 ${a.tool_rating}점` : ''} <span className="ml-1 text-xs font-normal text-mute">{seoulText(a.created_at)}</span></p>
                  {a.email && <p className="mt-1 break-all text-xs text-mute">{a.email}, 소식 {a.news ? '받기' : '안 받기'}, 안내 메일 {a.mailed_at ? '보냄' : '안 보냄'}</p>}
                  {texts.map(([label, k]) => a[k] && <p key={k} className="mt-1.5 whitespace-pre-line break-words text-sm text-ink-soft"><b className="font-medium text-ink">{label}:</b> {a[k]}</p>)}
                </li>
              ))}
            </ol>
          </section>
        </>
      )}
    </PageContainer>
  );
}
