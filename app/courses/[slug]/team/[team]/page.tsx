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
import { CopyCode, DailyReports, LiveRefresh, TeamDocCard, TeamName } from './TeamDocs';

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
  const dailies = Object.keys(team.docs).filter((k) => k.startsWith('daily:')).sort().reverse();
  return (
    <PageContainer className="py-10 sm:py-14">
      <LiveRefresh />
      <Link href={member ? teamPath(slug, key) : `/me/courses/${slug}?tab=projects`} className="text-sm text-mute hover:text-mocha">← {member ? '팀 프로젝트' : `${team.course.title} 팀 프로젝트`}</Link>
      <p className="mt-3 text-sm text-ink-soft">{team.project.title}, {periodLabel(team.project)}</p>
      <TeamName team={team.id} name={team.name} canEdit={canEdit} />
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        {team.members.map((m, i) => <span key={i} className={`rounded-full border px-3 py-1 ${m.me ? 'border-mocha bg-mocha-tint font-semibold text-ink' : 'border-line-strong text-ink'}`}>{m.name}{m.me && ' (나)'}</span>)}
        {canEdit && <CopyCode code={team.join_code} />}
      </div>
      {!member && <p className="mt-3 text-sm text-ink-soft">{canEdit ? '강사로 보고 있어요. 고친 칸에는 「강사」로 남아요.' : '보기만 할 수 있어요.'}</p>}
      {team.project.guide_md.trim() && (
        <section aria-label="강사 안내" className="guide-markdown mt-6 overflow-x-auto rounded-2xl bg-gardenia px-5 py-4 text-[15px] leading-relaxed text-ink"><ReactMarkdown remarkPlugins={[remarkGfm]}>{team.project.guide_md}</ReactMarkdown></section>
      )}

      <div className="mt-6 grid gap-4">
        <TeamDocCard {...card} docKey="members" title="👥 팀원 소개" doc={doc('members')} template={membersTemplate(team.members.map((m) => m.name))} startOpen />
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <TeamDocCard {...card} docKey="rules" title="📌 그라운드 룰" doc={doc('rules')} template={RULES_TEMPLATE} startOpen />
          <TeamDocCard {...card} docKey="links" title="🧑🏻‍💻 팀 저장소와 링크" doc={doc('links')} template={LINKS_TEMPLATE} startOpen />
        </div>
      </div>

      <section aria-labelledby="daily" className="mt-10">
        <h2 id="daily" className="text-xl font-bold text-ink">🗓️ 일일 보고서</h2>
        <p className="mt-1 break-keep text-sm text-ink-soft">데일리 스크럼이 끝나면 팀원이 돌아가며 하루에 한 장 써요. 강사는 「도움이 필요한 부분」부터 봐요.</p>
        <DailyReports {...card} today={seoulToday(clock())} days={dailies.map((k) => ({ day: k.slice(6), doc: team.docs[k] }))} template={DAILY_TEMPLATE} />
      </section>

      <section aria-labelledby="docs" className="mt-10">
        <h2 id="docs" className="text-xl font-bold text-ink">🗒️ 산출물</h2>
        <p className="mt-1 break-keep text-sm text-ink-soft">위에서부터 만드는 순서예요. 문서를 열면 틀이 들어 있어요. 대괄호 안은 예시이니 우리 팀 것으로 바꿔요.</p>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
          {TEAM_STAGES.map((s, i) => {
            const done = s.docs.filter((d) => (doc(`doc:${d.slug}`)?.version ?? 0) > 0).length;
            return (
              <section key={s.title} aria-labelledby={`stage-${i}`} className="rounded-2xl border border-line bg-cream px-4 py-4">
                <h3 id={`stage-${i}`} className="flex items-center gap-2 px-1 font-bold text-ink">{i + 1}. {s.title}<span className="text-sm font-normal tabular-nums text-mute">{done}/{s.docs.length}</span></h3>
                <div className="mt-3 grid gap-2">
                  {s.docs.map((d) => <TeamDocCard key={d.slug} {...card} docKey={`doc:${d.slug}`} title={d.title} what={d.what} optional={d.optional} doc={doc(`doc:${d.slug}`)} template={d.body} />)}
                </div>
              </section>
            );
          })}
        </div>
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
