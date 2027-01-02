import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DAY_KINDS, dayPath, scheduleDate, seoulToday, splitDays, TOP_BLOCK_KINDS, type ClassDay } from '@/lib/course/days';
import { blocksForViewer, daysForViewer } from '@/lib/course/dayStore';
import { periodLabel, projectsForViewer, teamIconSrc, teamPath } from '@/lib/course/teamPages';
import { CHANNELS, coursePath } from '@/lib/course/model';
import { namesItself } from '@/lib/course/guideParts';
import { lessonPostCounts } from '@/lib/gallery/store';
import { pickShareImage, plainSummary, shareMetadata } from '@/lib/share/meta';
import { createUserClient } from '@/lib/supabase/server';
import { loadCourse } from '../data';
import { VisibilityNote } from '../ui';
import { FoldArrow, FoldHint, FoldedBlocks, NoticeBlocks } from './blocks';
import ScheduleCalendar from './ScheduleCalendar';
import { DeckEmbed, PracticeZip, LiveJoin } from './deck';
import { dayGate } from '@/lib/course/daySurveyStore';
import PromptGallery from './PromptGallery';
import { TeacherBar } from './TeacherBar';
import { orderPrompts, promptCards } from '@/lib/azit/cards';
import { PROMPT_COURSE } from '@/lib/azit/model';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ key?: string | string[] }> };

const WATCH_LABEL: Record<string, string> = { youtube: '유튜브에서 강의 보기', inflearn: '인프런에서 강의 보기' };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const data = await loadCourse((await params).slug, (await searchParams).key);
  if (!data) return { title: '강의를 찾을 수 없어요 — ClassFlow', robots: { index: false } };
  const { course, lessons, key } = data;
  // 링크 공개·준비 중 강의는 검색에 나오면 안 된다. 공유 미리보기(SHARE-03)는 링크를 받은 사람용이라 그대로 둔다.
  return shareMetadata({
    title: `${course.title} — ClassFlow`,
    shareTitle: course.title,
    description: plainSummary(course.description) || `실습 갤러리 ${lessons.length}개 — 결과물 올리고 구경하기`,
    path: coursePath(course.slug, key),
    image: pickShareImage(course.cover_url),
    imageAlt: course.title,
    index: course.visibility === 'public',
  });
}

// 강의 소개 + 차시 목록 (HOME-02). 모바일 우선.
export default async function CoursePage({ params, searchParams }: Props) {
  const data = await loadCourse((await params).slug, (await searchParams).key);
  if (!data) notFound();
  const { course, lessons, key } = data;
  const client = await createUserClient({ readOnly: true });
  const [counts, days, blocks, projects] = await Promise.all([
    lessonPostCounts(client, course.slug, key).catch(() => new Map<number, number>()),
    daysForViewer(client, course.slug, key),
    blocksForViewer(client, course.slug, key),
    projectsForViewer(client, course.slug, key),
  ]);
  const cards = course.slug === PROMPT_COURSE ? await promptCards() : null; // GAL-13 유코의 아지트와 같은 순서와 그림
  // 노션 「이전 수업자료」처럼: 오늘(또는 가장 가까운 다음) 수업을 맨 위에, 지난 수업은 접는다 (CLS-07)
  const today = seoulToday(clock());
  const { focus, upcoming, past } = splitDays(days, today);
  const focusGate = focus ? await dayGate(client, { day: focus.id }) : null;
  const focusOpen = focus?.day === today && !!focusGate?.deck.open && !focus.live_code; // 실시간 수업 중에는 들어가는 버튼만 둔다(CLS-130). // CLS-117 잠긴 교안은 끼워 넣지 않는다
  // CLS-21 진행 중인 팀 프로젝트가 먼저, 없으면 가장 최근에 연 것
  const project = projects.find((p) => p.starts_on <= today && today <= p.ends_on) ?? projects[0];
  const myTeam = project?.teams.find((t) => t.id === project.mine);
  const focusLabel = focus ? (focus.day === today ? '오늘 수업' : focus.day > today ? '다음 수업' : '최근 수업') : '';
  const dayLink = (d: ClassDay) => dayPath(course.slug, key, d.day);

  return (
    <PageContainer className="py-10 sm:py-16">
      <TeacherBar slug={course.slug} />
      <VisibilityNote course={course} />
      {course.cover_url && (
        // eslint-disable-next-line @next/next/no-img-element -- 강사가 넣은 외부 주소라 next/image 도메인 설정을 쓰지 않는다
        <img src={course.cover_url} alt="" className="mt-6 aspect-video w-full rounded-2xl border border-line object-cover" />
      )}
      <p className="eyebrow mt-6">{CHANNELS[course.channel]} 강의</p>
      <h1 className="mt-2 text-2xl font-bold leading-snug text-ink sm:text-3xl">{course.title}</h1>
      {course.description && <p className="mt-4 whitespace-pre-line leading-relaxed text-ink-soft">{course.description}</p>}
      {course.external_url && (
        <a
          href={course.external_url} target="_blank" rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-1 rounded-full border border-line-strong px-5 py-2.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha"
        >
          {WATCH_LABEL[course.channel] ?? '강의 보러 가기'} ↗
        </a>
      )}

      <NoticeBlocks blocks={blocks.filter((b) => TOP_BLOCK_KINDS.includes(b.kind))} />
      {/* CLS-104: 링크 모음 · 전체 수업 일정을 공지 바로 아래에 — 날짜 목록 밑까지 내려가지 않아도 보이게 */}
      <FoldedBlocks blocks={blocks.filter((b) => !TOP_BLOCK_KINDS.includes(b.kind))} className="mt-4" />
      {days.length > 0 && (
        <details className="group mt-3 overflow-hidden rounded-2xl border border-line bg-paper">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-ink hover:bg-cream">
            <FoldArrow />
            📅 전체 수업 일정
            <span className="text-xs font-normal text-mute">{days.filter((d) => d.kind !== 'off').length}회</span>
            <span className="hidden text-xs font-normal text-mute sm:inline">바뀔 수 있어요</span>
            <FoldHint className="ml-auto" />
          </summary>
          <div className="border-t border-line p-3 sm:p-4">
            <ScheduleCalendar days={days} today={today} link={dayLink} />
          <details className="group/table mt-3">
            <summary className="cursor-pointer list-none px-1 text-xs font-semibold text-mute hover:text-ink">표로 보기 <span aria-hidden className="inline-block transition-transform group-open/table:rotate-180">▾</span></summary>
          <div className="mt-2 overflow-x-auto rounded-2xl border border-line bg-paper">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead className="bg-gardenia text-xs text-ink-soft">
                <tr><th className="px-4 py-2 font-semibold">날짜</th><th className="px-3 py-2 font-semibold">시간</th><th className="px-3 py-2 font-semibold">종류</th><th className="px-3 py-2 font-semibold">주제</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {[...days].sort((a, b) => a.day.localeCompare(b.day)).map((d) => (
                  <tr key={d.id} className={d.day === today ? 'bg-mocha-tint font-semibold' : d.kind === 'off' ? 'text-[#c0392b]' : ''} aria-current={d.day === today ? 'date' : undefined}>
                    <td className="whitespace-nowrap px-4 py-2 tabular-nums"><Link href={dayLink(d)} className="hover:text-mocha">{scheduleDate(d.day)}</Link>{d.day === today && <span className="ml-1.5 text-xs text-mocha">오늘</span>}</td>
                    <td className="whitespace-nowrap px-3 py-2 tabular-nums text-ink-soft">{d.time_text}</td>
                    <td className="whitespace-nowrap px-3 py-2">{DAY_KINDS[d.kind]}</td>
                    <td className="px-3 py-2 text-ink-soft">{d.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </details>
          </div>
        </details>
      )}

      {project && (
        <Link href={teamPath(course.slug, key, project.mine ?? undefined)} className="mt-3 flex items-center gap-3 rounded-2xl border border-line-strong bg-paper px-4 py-3 hover:border-mocha">
          <img src={myTeam ? teamIconSrc(myTeam) : '/ui/team/members.webp'} alt="" width={160} height={160} className="h-12 w-12 shrink-0 rounded-xl object-cover" />
          <span className="min-w-0 flex-1"><b className="block text-[15px] text-ink">{project.mine ? `우리 팀 페이지: ${myTeam?.name ?? ''}` : '팀 프로젝트: 우리 팀 만들기'}</b><span className="text-sm text-ink-soft">{project.title}, {periodLabel(project)}</span></span>
          <span aria-hidden className="text-mute">›</span>
        </Link>
      )}

      {focus && (
        <section aria-labelledby="days" className="mt-10">
          <h2 id="days" className="text-lg font-semibold text-ink">수업자료</h2>
          {/* 공유 링크 하나로: 오늘 차시 교안이 바로 보이고, 실시간 수업 중이면 바로 들어간다 (CLS-42) */}
          {(focus.day === today || focus.live_code) && (
            <div className="mt-4 grid gap-3">
              <LiveJoin day={focus} />
              {focusOpen && <DeckEmbed day={focus} course={course.slug} accessKey={key} />}
              {focusGate?.guide.open && <PracticeZip day={focus} />}
            </div>
          )}
          <Link href={dayLink(focus)} className="mt-4 flex items-center gap-4 rounded-2xl border border-mocha bg-mocha-tint px-5 py-4 hover:bg-gardenia">
            <span className="min-w-0 flex-1">
              <span className="rounded-full bg-mocha px-2 py-0.5 text-xs font-bold text-white">{focusLabel}</span>
              <span className="mt-2 block text-lg font-bold tabular-nums text-ink">{focus.title}{focus.kind !== 'class' && <span className="ml-2 align-middle text-xs font-normal text-ink-soft">{DAY_KINDS[focus.kind]}</span>}</span>
              {focus.summary && <span className="mt-1 block text-sm text-ink-soft">{focus.summary}</span>}
              <span className="mt-2 block text-sm font-semibold text-mocha-deep">실습가이드와 자료 모두 보기</span>
            </span>
            <span aria-hidden className="text-xl text-mocha">›</span>
          </Link>

          {upcoming.length > 0 && <DayList days={upcoming.slice(0, 3)} link={dayLink} className="mt-3" />}
          {/* CLS-104: 다음 수업은 3개까지만 펼치고 나머지는 접는다 — 날짜가 길게 이어져 아래 칸이 묻히지 않게 */}
          {upcoming.length > 3 && (
            <details className="group mt-3 overflow-hidden rounded-2xl border border-line bg-paper">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-ink hover:bg-cream">
            <FoldArrow />
                🗓️ 이후 수업 {upcoming.length - 3}개
                <FoldHint className="ml-auto" />
              </summary>
              <div className="border-t border-line p-3"><DayList days={upcoming.slice(3)} link={dayLink} /></div>
            </details>
          )}

          {past.length > 0 && (
            <details className="group mt-3 overflow-hidden rounded-2xl border border-line bg-paper">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-semibold text-ink hover:bg-cream">
            <FoldArrow />
                🗂️ 이전 수업자료 {past.length}개
                <FoldHint className="ml-auto" />
              </summary>
              <div className="border-t border-line p-3"><DayList days={past} link={dayLink} /></div>
            </details>
          )}

        </section>
      )}

      <section className="mt-12">
        <h2 className="text-lg font-semibold text-ink">🖼️ 실습 갤러리 <span className="text-sm font-normal text-mute">{lessons.length}개</span></h2>
        {lessons.length === 0 ? (
          <p className="mt-3 text-sm text-mute">아직 등록된 실습 갤러리가 없어요.</p>
        ) : cards?.size ? (
          <PromptGallery lessons={orderPrompts(lessons, cards)} cards={cards} counts={counts} href={(n) => coursePath(course.slug, key, n)} />
        ) : (
          <ol className="mt-4 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link href={coursePath(course.slug, key, l.number)} className="flex items-center gap-3 px-4 py-4 hover:bg-cream">
                  {!namesItself(l.title) && <span className="w-12 shrink-0 text-sm tabular-nums text-mute">{l.number}번</span>}
                  <span className="min-w-0 flex-1 truncate text-ink">{l.title}</span>
                  {(counts.get(l.number) ?? 0) > 0 && <span className="shrink-0 text-xs text-mute">결과물 {counts.get(l.number)}</span>}
                  <span aria-hidden className="text-mute">›</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-3 text-xs text-mute">갤러리마다 실습 안내를 보고, 내 결과물을 올리고, 다른 사람 결과물을 구경할 수 있어요.</p>
      </section>
    </PageContainer>
  );
}

function clock() {
  return Date.now();
}

function DayList({ days, link, className = '' }: { days: ClassDay[]; link: (d: ClassDay) => string; className?: string }) {
  return (
    <ol className={`divide-y divide-line overflow-hidden rounded-2xl border border-line bg-paper ${className}`}>
      {days.map((d) => (
        <li key={d.id}>
          <Link href={link(d)} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3 hover:bg-cream">
            <span className="font-semibold tabular-nums text-ink">{d.title}</span>
            {d.kind !== 'class' && <span className="rounded-full bg-gardenia px-2 py-0.5 text-xs text-ink-soft">{DAY_KINDS[d.kind]}</span>}
            <span className="min-w-0 flex-1 truncate text-sm text-ink-soft">{d.summary}</span>
            <span aria-hidden className="text-mute">›</span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
