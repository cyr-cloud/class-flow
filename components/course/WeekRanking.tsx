// 수업 관리 「주간 랭킹」 탭 (CLS-147). 고른 주의 수업 기록만 읽는다.
// 볼 수 있는지는 DB(ops_days → ops_courses = 관리자, 주강사, 팀원)가 정한다.
import Link from 'next/link';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ClassDay } from '@/lib/course/days';
import { teamsOfWeek, type ManagedProject } from '@/lib/course/teamPages';
import { groupWeeks, rosterTeams, weekRanking } from '@/lib/course/weekRanking';
import { participantNames } from '@/lib/live/participants';
import { readPeriods } from '@/lib/live/server';
import WeekRankBox from '@/app/me/courses/WeekRankBox';

type Opened = { id: string; live_code: string | null; past_live_codes: string[] | null };

export default async function WeekRanking({ client, course, days, roster, projects, chosen }: {
  client: SupabaseClient; course: { id: string; slug: string; title: string }; days: ClassDay[]; roster: string; projects: ManagedProject[]; chosen: string | null;
}) {
  const { data, error } = await client.rpc('ops_days', { p_course: course.id });
  if (error) return <p role="alert" className="px-5 py-5 text-sm text-ink-soft">수업 기록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>;
  const codes = new Map(((data ?? []) as Opened[]).map((d) => [d.id, [...new Set([...(d.past_live_codes ?? []), ...(d.live_code ? [d.live_code] : [])])]]));
  const weeks = groupWeeks(days.filter((d) => codes.get(d.id)?.length));
  if (weeks.length === 0) return <p className="px-5 py-5 text-sm text-ink-soft">아직 실시간 수업을 연 날이 없어요. 수업을 열면 그 주의 점수가 여기에 모여요.</p>;
  const week = weeks.find((w) => w.id === chosen) ?? weeks[weeks.length - 1];
  const read = await Promise.all(week.days.map(async (d) => {
    const all = await Promise.all(codes.get(d.id)!.map((c) => readPeriods(c).catch(() => null)));
    return { lost: all.some((p) => p === null), states: all.flatMap((p) => p ?? []).map((p) => p.state) };
  }));
  // 기간마다 팀이 바뀌므로 그 주에 열린 팀 프로젝트의 팀을 먼저 쓰고, 없으면 학생 정보 표를 쓴다(CLS-21)
  const project = teamsOfWeek(projects, week.days.map((d) => d.day));
  const teams = project?.roster ?? rosterTeams(roster);
  const result = weekRanking(read.map((r) => participantNames(r.states)), teams);
  const live = week.days.filter((d) => d.live_code).length, lost = week.days.filter((_, i) => read[i].lost);
  return (
    <div className="px-5 py-5">
      <nav aria-label="주차 고르기" className="flex flex-wrap gap-2">
        {weeks.map((w) => (
          <Link key={w.id} href={`/me/courses/${course.slug}?tab=week&week=${w.id}`} aria-current={w.id === week.id ? 'page' : undefined}
            className={`rounded-full border px-4 py-1.5 text-sm font-medium ${w.id === week.id ? 'border-ink bg-ink text-white' : 'border-line-strong text-ink hover:border-mocha hover:text-mocha'}`}>{w.label}</Link>
        ))}
      </nav>
      <p className="mt-3 text-sm text-ink-soft">수업 {week.days.length}일을 더했어요: {week.days.map((d) => d.title).join(', ')}{live > 0 && '. 지금 수업 중인 날이 있어 점수가 더 올라갈 수 있어요'}</p>
      {lost.length > 0 && <p role="alert" className="mt-1 text-sm text-mocha-deep">{lost.map((d) => d.title).join(', ')} 기록 일부를 읽지 못해 점수에서 빠졌어요.</p>}
      <WeekRankBox key={week.id} board={`week-${course.id}-${week.id}`} title={course.title} week={week.label} {...result} teamSource={project ? `「${project.title}」 팀` : '학생 정보 표'} hasRoster={teams.length > 0} rosterHref={`/me/courses/${course.slug}?tab=students`} />
    </div>
  );
}
