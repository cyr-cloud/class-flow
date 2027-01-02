import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import PageContainer from '@/components/PageContainer';
import { seoulToday } from '@/lib/course/days';
import { cleanAccessKey } from '@/lib/course/model';
import { LINKS_TEMPLATE, membersTemplate, periodLabel, readTeamPage, RULES_TEMPLATE, teamPath } from '@/lib/course/teamPages';
import { DAILY_TEMPLATE, TEAM_STAGES } from '@/lib/course/teamTemplates';
import { createUserClient, currentUser } from '@/lib/supabase/server';
import { leaveTeam } from '../actions';
import StagePath from './StagePath';
import TeamIcon from './TeamIcon';
import DailyReports from './DailyReports';
import { CopyCode, LiveRefresh, TeamDocCard, TeamName } from './TeamDocs';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '팀 페이지 — ClassFlow', robots: { index: false } };

// 팀 페이지 (CLS-21). 강사가 노션에 만들어 주던 팀 템플릿과 같은 순서: 팀원, 그라운드 룰과 링크, 일일 보고서, 산출물 여섯 단계
export default async function TeamPageView({ params, searchParams }: { params: Promise<{ slug: string; team: string }>; searchParams: Promise<{ key?: string | string[] }> }) {
  const { slug, team: teamId } = await params;
  const raw = (await searchParams).key, key = cleanAccessKey(Array.isArray(raw) ? raw[0] : raw);
  if (!(await currentUser())) redirect('/login?next=' + encodeURIComponent(teamPath(slug, key, teamId)));
  const team = await readTeamPage(await createUserClient({ readOnly: true }), teamId);
  // 다른 팀이거나 없는 팀이면 있는지도 알리지 않는다
  if (!team || team.course.slug !== slug) notFound();
  const canEdit = team.access !== 'view', member = team.access === 'member';
  const doc = (k: string) => team.docs[k] ?? null;
  const card = { team: team.id, canEdit };
  const dated = [...new Set(Object.keys(team.docs).filter((k) => /^(daily|feedback):/.test(k)).map((k) => k.split(':')[1]))];
  const written = (k: string) => (team.docs[k]?.version ?? 0) > 0;
  const stages = TEAM_STAGES.map((s, i) => ({
    title: s.title, art: `/ui/team/stage-${i + 1}.webp`, done: s.docs.filter((d) => written(`doc:${d.slug}`)).length, total: s.docs.length,
    left: s.docs.some((d) => !d.optional && !written(`doc:${d.slug}`)),
    panel: <div className="grid gap-2">{s.docs.map((d) => <TeamDocCard key={d.slug} {...card} docKey={`doc:${d.slug}`} title={d.title} what={d.what} optional={d.optional} doc={doc(`doc:${d.slug}`)} template={d.body} />)}</div>,
  }));
  const done = stages.reduce((n, s) => n + s.done, 0), total = stages.reduce((n, s) => n + s.total, 0);
  const now = Math.max(0, stages.findIndex((s) => s.left));
  const heading = (id: string, art: string, title: string, text: string) => (
    <div className="flex items-center gap-3"><img src={`/ui/team/${art}.webp`} alt="" width={160} height={160} className="h-14 w-14 shrink-0 object-contain" />
      <div><h2 id={id} className="text-xl font-bold text-ink">{title}</h2><p className="break-keep text-sm text-ink-soft">{text}</p></div></div>
  );
  return (
    <PageContainer className="py-8 sm:py-12">
      <LiveRefresh />
      <Link href={member ? teamPath(slug, key) : `/me/courses/${slug}?tab=projects`} className="text-sm text-mute hover:text-mocha">← {member ? '팀 프로젝트' : `${team.course.title} 팀 프로젝트`}</Link>
      <header className="mt-3 grid rounded-3xl bg-gardenia md:grid-cols-[1fr_19rem] lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-wrap items-start gap-5 px-5 py-6 sm:px-7 sm:py-8">
          <TeamIcon team={team.id} icon={team.icon} name={team.name} canEdit={canEdit} />
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-sm text-ink-soft">{team.project.title}, {periodLabel(team.project)}</p>
            <TeamName team={team.id} name={team.name} canEdit={canEdit} />
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              {team.members.map((m, i) => <span key={i} className={`rounded-full border px-3 py-1 ${m.me ? 'border-mocha bg-mocha-tint font-semibold text-ink' : 'border-line-strong bg-paper text-ink'}`}>{m.name}{m.me && ' (나)'}</span>)}
              {canEdit && <CopyCode code={team.join_code} />}
            </div>
            <div className="mt-5 max-w-md">
              <p className="flex justify-between text-sm text-ink"><span>모은 산출물</span><b className="tabular-nums">{done}/{total}</b></p>
              <div role="progressbar" aria-label="모은 산출물" aria-valuenow={done} aria-valuemin={0} aria-valuemax={total} className="mt-1.5 h-3 overflow-hidden rounded-full bg-paper"><div className="h-full rounded-full bg-tendril" style={{ width: `${(done / total) * 100}%` }} /></div>
            </div>
          </div>
        </div>
        <img src="/ui/team/hero.webp" alt="" width={960} height={640} className="hidden h-full max-h-80 w-full rounded-r-3xl object-cover md:block" />
      </header>
      {!member && <p className="mt-3 text-sm text-ink-soft">{canEdit ? '강사로 보고 있어요. 고친 칸에는 「강사」로 남아요.' : '보기만 할 수 있어요.'}</p>}
      {team.project.guide_md.trim() && (
        <section aria-label="강사 안내" className="guide-markdown mt-5 overflow-x-auto rounded-2xl border border-line-strong bg-paper px-5 py-4 text-[15px] leading-relaxed text-ink"><ReactMarkdown remarkPlugins={[remarkGfm]}>{team.project.guide_md}</ReactMarkdown></section>
      )}

      <div className="mt-6 grid gap-4">
        <TeamDocCard {...card} docKey="members" title="팀원 소개" art="/ui/team/members.webp" doc={doc('members')} template={membersTemplate(team.members.map((m) => m.name))} startOpen />
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <TeamDocCard {...card} docKey="rules" title="그라운드 룰" art="/ui/team/rules.webp" doc={doc('rules')} template={RULES_TEMPLATE} startOpen />
          <TeamDocCard {...card} docKey="links" title="팀 저장소와 링크" art="/ui/team/links.webp" doc={doc('links')} template={LINKS_TEMPLATE} startOpen />
        </div>
      </div>

      <section aria-labelledby="daily" className="mt-12">
        {heading('daily', 'daily', '일일 보고서와 강사 피드백', '데일리 스크럼이 끝나면 팀원이 돌아가며 하루에 한 장 써요. 날짜를 누르면 그날 보고서와 피드백이 나와요.')}
        <DailyReports {...card} canFeedback={team.access === 'manage'} today={seoulToday(clock())} from={team.project.starts_on} to={team.project.ends_on} days={dated.map((day) => ({ day, report: doc(`daily:${day}`), feedback: doc(`feedback:${day}`) }))} template={DAILY_TEMPLATE} />
      </section>

      <section aria-labelledby="docs" className="mt-12">
        {heading('docs', 'docs', '산출물', '그림을 누르면 그 단계의 문서가 나와요. 틀의 대괄호 안은 예시이니 우리 팀 것으로 바꿔요.')}
        <StagePath stages={stages.map(({ title, art, done: n, total: m, panel }) => ({ title, art, done: n, total: m, panel }))} start={now} />
      </section>

      {member && (
        <form action={leaveTeam} className="mt-12 border-t border-line pt-5">
          <input type="hidden" name="slug" value={slug} /><input type="hidden" name="key" value={key ?? ''} /><input type="hidden" name="team" value={team.id} />
          <details className="text-sm"><summary className="cursor-pointer text-mute hover:text-ink">팀에서 나가기</summary>
            <p className="mt-2 text-ink-soft">나가면 이 페이지를 볼 수 없어요. 쓴 글은 팀에 남고, 참여 코드로 다시 들어올 수 있어요.</p>
            <button className="mt-3 rounded-full border border-line-strong px-4 py-2 text-ink hover:border-mocha hover:text-mocha">이 팀에서 나가기</button>
          </details>
        </form>
      )}
    </PageContainer>
  );
}

function clock() {
  return Date.now();
}
