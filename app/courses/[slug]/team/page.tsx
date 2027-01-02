import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import PageContainer from '@/components/PageContainer';
import { seoulToday } from '@/lib/course/days';
import { coursePath } from '@/lib/course/model';
import { periodLabel, projectsForViewer, teamIconSrc, teamPath } from '@/lib/course/teamPages';
import { createUserClient, currentUser } from '@/lib/supabase/server';
import { loadCourse } from '../../data';
import TeamEnter from './TeamEnter';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '팀 프로젝트 — ClassFlow', robots: { index: false } };

// 과정의 팀 프로젝트 기간과 우리 팀 (CLS-21)
export default async function TeamsPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const data = await loadCourse((await params).slug, (await searchParams).key);
  if (!data) notFound();
  const { course, key } = data;
  const [user, projects] = await Promise.all([currentUser(), createUserClient({ readOnly: true }).then((c) => projectsForViewer(c, course.slug, key))]);
  const today = seoulToday(clock());
  return (
    <PageContainer className="py-10 sm:py-16">
      <Link href={coursePath(course.slug, key)} className="text-sm text-mute hover:text-mocha">← {course.title}</Link>
      <header className="mt-3 grid items-center overflow-hidden rounded-3xl bg-gardenia sm:grid-cols-[1fr_16rem] md:grid-cols-[1fr_22rem]">
        <div className="px-6 py-7">
          <h1 className="text-2xl font-bold text-ink sm:text-3xl">팀 프로젝트</h1>
          <p className="mt-3 break-keep text-[15px] leading-relaxed text-ink-soft">기간마다 팀 페이지를 하나 만들어 회의 내용과 산출물을 모아요. 팀 글은 우리 팀과 강사, 운영자만 볼 수 있어요.</p>
        </div>
        <img src="/ui/team/hero.webp" alt="" width={960} height={640} className="h-44 w-full object-cover sm:h-full sm:max-h-60" />
      </header>
      {projects.length === 0 && <p className="mt-8 rounded-2xl bg-gardenia px-5 py-5 text-ink-soft">아직 열린 팀 프로젝트가 없어요. 강사가 기간을 열면 여기에 나와요.</p>}
      {projects.map((p) => (
        <section key={p.id} aria-labelledby={`p-${p.id}`} className="mt-8 rounded-2xl border border-line bg-paper px-5 py-5 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h2 id={`p-${p.id}`} className="text-xl font-bold text-ink">{p.title}</h2>
            <span className="text-sm tabular-nums text-ink-soft">{periodLabel(p)}</span>
            {p.starts_on <= today && today <= p.ends_on && <span className="rounded-full bg-mocha px-2.5 py-0.5 text-xs font-bold text-white">진행 중</span>}
          </div>
          {p.guide_md.trim() && <div className="guide-markdown mt-4 overflow-x-auto text-[15px] leading-relaxed text-ink"><ReactMarkdown remarkPlugins={[remarkGfm]}>{p.guide_md}</ReactMarkdown></div>}
          {p.mine
            ? <Link href={teamPath(course.slug, key, p.mine)} className="mt-5 inline-block rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white hover:bg-mocha-deep">우리 팀 페이지 열기: {p.teams.find((t) => t.id === p.mine)?.name} →</Link>
            : user
              ? p.ends_on >= today ? <TeamEnter slug={course.slug} accessKey={key} project={p.id} /> : <p className="mt-4 text-sm text-mute">끝난 기간이에요.</p>
              : <Link href={`/login?next=${encodeURIComponent(teamPath(course.slug, key))}`} className="mt-5 inline-block rounded-full bg-ink px-6 py-3 text-[15px] font-semibold text-white hover:bg-mocha-deep">로그인하고 팀 만들기</Link>}
          {p.teams.length > 0 && (
            <ul aria-label="지금 있는 팀" className="mt-5 flex flex-wrap gap-2">
              {p.teams.map((t) => <li key={t.id} className={`flex items-center gap-2.5 rounded-2xl border py-1.5 pl-1.5 pr-4 ${t.id === p.mine ? 'border-mocha bg-mocha-tint' : 'border-line bg-cream'}`}><img src={teamIconSrc(t)} alt="" width={160} height={160} className="h-10 w-10 rounded-xl object-cover" /><span className="text-sm font-semibold text-ink">{t.name} <span className="font-normal text-ink-soft">{t.members}명</span></span></li>)}
            </ul>
          )}
        </section>
      ))}
    </PageContainer>
  );
}

function clock() {
  return Date.now();
}
