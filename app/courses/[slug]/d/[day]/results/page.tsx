import 'server-only';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import PageContainer from '@/components/PageContainer';
import { loadCourse } from '@/app/courses/data';
import { dayPath, parseDate } from '@/lib/course/days';
import { daysForViewer } from '@/lib/course/dayStore';
import { realAnswers, scoreRows, type SurveyResult } from '@/lib/course/daySurvey';
import { dayGate, surveySecret } from '@/lib/course/daySurveyStore';
import { PRE_SURVEY, type CountRow } from '@/lib/course/preSurvey';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '설문 결과 — ClassFlow', robots: { index: false } };

type Props = { params: Promise<{ slug: string; day: string }>; searchParams: Promise<{ key?: string | string[] }> };

function Bars({ rows }: { rows: CountRow[] }) {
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

const card = 'rounded-2xl border border-line-strong bg-paper px-5 py-5';

function Score({ title, values }: { title: string; values: number[] }) {
  const { average, rows } = scoreRows(values);
  return (
    <section className={card}>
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

function Words({ title, list }: { title: string; list: string[] }) {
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

/** 설문 결과 (CLS-130): 설문을 보낸 사람과 강사만 본다. 이메일과 소식 받기는 DB 함수가 아예 돌려주지 않는다 */
export default async function ResultsPage({ params, searchParams }: Props) {
  const { slug, day: raw } = await params;
  const date = parseDate(raw);
  const data = date ? await loadCourse(slug, (await searchParams).key) : null;
  if (!data) notFound();
  const client = await createUserClient({ readOnly: true });
  const day = (await daysForViewer(client, data.course.slug, data.key)).find((d) => d.day === date);
  if (!day) notFound();
  const back = dayPath(data.course.slug, data.key, day.day);
  const { gate, token } = await dayGate(client, { day: day.id });
  if (!gate?.enabled) notFound();
  const manager = !token && (await client.rpc('can_manage_course', { target: gate.course_id })).data === true;
  const head = (
    <>
      <Link href={back} className="inline-block text-sm text-mute hover:text-mocha">← {data.course.title}</Link>
      <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">📊 설문 결과</h1>
    </>
  );
  if (!token && !manager) {
    return (
      <PageContainer className="py-10 sm:py-14">
        {head}
        <p className="mt-6 rounded-2xl border border-line-strong bg-cream px-5 py-5 text-ink-soft">설문을 보내면 다른 분들의 답을 볼 수 있어요.</p>
        <Link href={`${back}#survey`} className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">설문하러 가기</Link>
      </PageContainer>
    );
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const { data: rows, error } = url && surveySecret()
    ? await createClient(url, surveySecret(), { auth: { persistSession: false, autoRefreshToken: false } }).rpc('day_survey_results', { p_day: day.id })
    : { data: null, error: { message: 'no key' } };
  if (error) console.error('day_survey_results', error.message);
  const answers = (rows as SurveyResult[] | null) ?? [];
  const pre = PRE_SURVEY[`${data.course.slug}/${day.day}`] ?? [];
  return (
    <PageContainer className="py-10 sm:py-14">
      {head}
      <p className="mt-2 text-ink-soft">지금까지 {answers.length}명이 답했어요. 이름과 이메일은 보이지 않아요. 새로고침하면 새 답이 더해져요.</p>
      {error && <p role="alert" className="mt-4 text-sm text-mocha-deep">답을 불러오지 못했어요. 잠시 뒤에 새로고침해 주세요.</p>}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Score title="오늘 어떠셨나요?" values={answers.map((a) => a.rating)} />
        <Score title="클래스플로우로 수업한 경험은 어땠나요?" values={answers.flatMap((a) => a.tool_rating ?? [])} />
        {pre.map((p) => <section key={p.title} className={card}><h2 className="font-bold text-ink">{p.title}</h2><p className="mt-1 text-xs text-mute">신청할 때 받은 답</p><Bars rows={p.rows} /></section>)}
      </div>
      <div className="mt-10 grid gap-10">
        <Words title="가장 도움이 되었던 내용" list={realAnswers(answers.map((a) => a.helpful))} />
        <Words title="다음에 듣고 싶은 주제" list={realAnswers(answers.map((a) => a.next_topic))} />
        <Words title="클래스플로우에 있으면 좋겠는 기능" list={realAnswers(answers.map((a) => a.wish))} />
        <Words title="아쉬웠던 점" list={realAnswers(answers.map((a) => a.improve))} />
      </div>
    </PageContainer>
  );
}
