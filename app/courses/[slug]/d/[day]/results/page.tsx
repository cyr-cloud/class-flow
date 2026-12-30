import 'server-only';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageContainer from '@/components/PageContainer';
import { loadCourse } from '@/app/courses/data';
import { dayPath, parseDate } from '@/lib/course/days';
import { daysForViewer } from '@/lib/course/dayStore';
import { PRE_SURVEY, PRE_SURVEY_WORDS, type CountRow } from '@/lib/course/preSurvey';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '사전 설문 결과 — ClassFlow', robots: { index: false } };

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

/** 사전 설문 결과 (CLS-130): 신청할 때 받은 답만 보여 준다. 사후 설문 답은 강사 관리 화면에서만 본다
    (2026-12-30 사용자 「사후설문까지 보여주면 안되지, 사전설문한걸 학생들한테 미리 보여달라는건데」) */
export default async function ResultsPage({ params, searchParams }: Props) {
  const { slug, day: raw } = await params;
  const date = parseDate(raw);
  const data = date ? await loadCourse(slug, (await searchParams).key) : null;
  if (!data) notFound();
  const client = await createUserClient({ readOnly: true });
  const day = (await daysForViewer(client, data.course.slug, data.key)).find((d) => d.day === date);
  const id = `${data.course.slug}/${day?.day}`;
  const pre = PRE_SURVEY[id];
  if (!day || !pre) notFound();
  return (
    <PageContainer className="py-10 sm:py-14">
      <Link href={dayPath(data.course.slug, data.key, day.day)} className="inline-block text-sm text-mute hover:text-mocha">← {data.course.title}</Link>
      <h1 className="mt-3 text-2xl font-bold text-ink sm:text-3xl">📊 사전 설문 결과</h1>
      <p className="mt-2 text-ink-soft">신청하실 때 남겨 주신 답이에요. 누가 적었는지는 보이지 않아요.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {pre.map((p) => <section key={p.title} className={card}><h2 className="font-bold text-ink">{p.title}</h2><Bars rows={p.rows} /></section>)}
      </div>
      <div className="mt-10"><Words title="가장 기대하는 내용과 궁금한 점" list={PRE_SURVEY_WORDS[id] ?? []} /></div>
    </PageContainer>
  );
}
