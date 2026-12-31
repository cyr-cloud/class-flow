import { DayRewardCard } from './DayRewardCard';
import { MoreToDo } from './MoreToDo';
import { myDayReward } from '@/lib/live/dayReward';
import { currentUser } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PRE_SURVEY } from '@/lib/course/preSurvey';
import { DAY_KINDS, dayPath, resultsPath, lectureIndex, liveWebDeck, parseDate } from '@/lib/course/days';
import { hasLecturePdf } from '@/lib/lecture/hasLecturePdf';
import { lecturePassUrl } from '@/lib/lecture/passUrl';
import { daysForViewer } from '@/lib/course/dayStore';
import { coursePath } from '@/lib/course/model';
import { namesItself } from '@/lib/course/guideParts';
import { lessonPostCounts } from '@/lib/gallery/store';
import { createUserClient } from '@/lib/supabase/server';
import { dayLive, reviewHref } from '@/lib/live/dayLive';
import { loadCourse } from '../../../data';
import { VisibilityNote } from '../../../ui';
import { DeckEmbed, LiveJoin, PracticeZip, isZip } from '../../deck';
import { SurveyCard } from '../../SurveyGate';
import { TeacherBar } from '../../TeacherBar';
import { dayGate } from '@/lib/course/daySurveyStore';
import { dayMore } from '@/lib/course/dayMore';
import PageContainer from '@/components/PageContainer';
import ChatLogList from '@/components/course/ChatLogList';
import { dayChatAccess, readDayLogs } from '@/lib/course/chatArchive';
import { mergeLogs } from '@/lib/course/chatLog';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string; day: string }>; searchParams: Promise<{ key?: string | string[] }> };

async function loadDay(slug: string, rawDay: string, rawKey: unknown) {
  const date = parseDate(rawDay);
  const data = date ? await loadCourse(slug, rawKey) : null;
  if (!data || !date) return null;
  const client = await createUserClient({ readOnly: true });
  const days = await daysForViewer(client, data.course.slug, data.key);
  const index = days.findIndex((d) => d.day === date);
  if (index < 0) return null;
  return { ...data, client, day: days[index], prev: days[index - 1] ?? null, next: days[index + 1] ?? null };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug, day } = await params;
  const data = await loadDay(slug, day, (await searchParams).key);
  if (!data) return { title: '차시를 찾을 수 없어요 — ClassFlow', robots: { index: false } };
  return { title: `${data.day.title}, ${data.course.title} — ClassFlow`, robots: { index: data.course.visibility === 'public' } };
}

// 학생 차시 페이지 (CLS-13·42). 노션 날짜 페이지처럼: 맨 위 교안(수업 화면), 아래 📝 실습가이드 목록
export default async function DayPage({ params, searchParams }: Props) {
  const { slug, day: rawDay } = await params;
  const data = await loadDay(slug, rawDay, (await searchParams).key);
  if (!data) notFound();
  const { course, lessons, key, day, prev, next, client } = data;
  const dayLessons = lessons
    .filter((l) => l.day_id === day.id)
    .sort((a, b) => (a.day_position ?? 0) - (b.day_position ?? 0) || a.number - b.number);
  const counts = await lessonPostCounts(client, course.slug, key).catch(() => new Map<number, number>());
  // 실시간 수업이 붙은 차시면 그 수업의 실습을 가이드·갤러리로 쓴다 — 수업 중·복습·여기 어디서 올려도 한 곳(CLS-65)
  // CLS-117: 설문을 켠 차시는 수업 시간과 설문을 보낸 사람에게만 자료를 보여 준다
  const me = await currentUser();
  const gate = await dayGate(client, { day: day.id });
  const live = gate.deck.open && gate.guide.open ? await dayLive(day.id).catch(() => null) : null;
  const liveLabs = live?.labs.length ? live.labs : null;
  const surveyFirst = !!gate.gate && (!gate.deck.open || !gate.guide.open);
  // CLS-141 2026-12-31 사용자 「사후 설문 참여를 위로 올려서 티나게, 참여한 사람한텐 더이상 안보이게」
  const surveyTop = surveyFirst || gate.surveyOpen || !!gate.token;
  const qna = dayLessons.filter((l) => /^Q&A/.test(l.title));
  // 실시간 수업이 붙은 차시는 교안 입구를 수업 화면 하나로 — 교안만 보이는 미리보기·웹교안 버튼은 뺀다(CLS-69)
  const classScreen = !!live && (live.live || live.deck);
  const label = (l: { code?: string | null; number: number; title: string }) => l.code || (namesItself(l.title) ? '' : `실습 ${l.number}`);
  // PDF 칸이 비어도 웹교안 폴더에 lecture.pdf가 있으면 그것을 교안으로 보여 준다(CLS-63c)
  const webFolder = liveWebDeck(day.html_url);
  // CLS-142 시간이 남거나 복습하고 싶은 사람만 하는 것. 자료가 잠긴 동안(설문)에는 함께 숨긴다
  const more = gate.guide.open ? await dayMore(webFolder?.split('/')[2], me?.id ?? null) : [];
  const webPdf = !day.deck_url && webFolder && await hasLecturePdf(webFolder.split('/')[2]).catch(() => false)
    ? lecturePassUrl(`${webFolder}lecture.pdf`, { course: course.slug, day: day.day, key })
    : null;
  // CLS-106 강사가 「학생에게 채팅 기록 공개」를 켠 차시면 그 과정 학생에게 그날 채팅을 읽기 전용으로(결석한 학생용).
  // 읽어도 되는지는 DB 함수 day_chat_access가 정한다. 강사 · 운영자는 내 수업 > 「수업 채팅 기록」에서 본다
  const chatAccess = await dayChatAccess(client, day.id).catch(() => null);
  // CLS-139 강사가 참여 보상 발자국을 연 차시면 받기 버튼
  const reward = await myDayReward(day.id, me?.id ?? null).catch(() => null);
  const chat = chatAccess && !chatAccess.staff ? mergeLogs((await readDayLogs(chatAccess)).logs) : null;

  return (
    <PageContainer className="py-10 sm:py-14">
      <TeacherBar slug={course.slug} day={day.day} />
      <VisibilityNote course={course} />
      <Link href={coursePath(course.slug, key)} className="mt-4 inline-block text-sm text-mute hover:text-mocha">← {course.title}</Link>
      <p className="eyebrow mt-3">{DAY_KINDS[day.kind]}{day.time_text ? `, ${day.time_text}` : ''}</p>
      <h1 className="mt-2 text-2xl font-bold tabular-nums text-ink sm:text-3xl">{day.title}</h1>
      {day.summary && <p className="mt-2 leading-relaxed text-ink-soft">{day.summary}</p>}
      {!day.visible && <p className="mt-3 text-xs text-mute">숨긴 차시예요. 강사에게만 보여요.</p>}

      {/* 공유 링크로 들어오면 교안이 바로 보이고, 실시간 수업 중이면 강사 화면을 따라간다 (CLS-42) */}
      <div className="mt-6 grid gap-3">
        {/* 설문을 받는 동안에는 맨 위. 자료가 잠겼을 때만 펼쳐 두고, 아니면 누를 때 펼친다. 사용자 「날짜 칸 클릭하니까 설문조사가 열리는데? 이상함」(CLS-130) */}
        {surveyTop && <SurveyCard g={gate} slug={course.slug} day={day.day} accessKey={key} folded={!surveyFirst} />}
        <LiveJoin day={day} />
        {reward && reward.state !== 'none' && <DayRewardCard dayId={day.id} code={reward.code} amount={reward.amount} top={reward.top} state={reward.state} />}
        {live && !live.live && live.deck && (
          <Link href={reviewHref(live.code)} className="flex items-center gap-4 rounded-2xl bg-ink px-6 py-6 text-white hover:bg-mocha-deep">
            <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-lg">▶</span>
            <span className="min-w-0 flex-1">
              <b className="block text-lg">수업 화면 다시 보기, 복습하기</b>
              <span className="text-sm text-white/70">그날 교안을 혼자 넘겨 보면서 퀴즈를 다시 풀고, 실습 결과물을 올리고 봐요</span>
            </span>
            <span aria-hidden className="text-2xl">›</span>
          </Link>
        )}
        {gate.deck.open && !classScreen && !day.live_code && <DeckEmbed day={day} course={course.slug} accessKey={key} />}
        {gate.guide.open && <PracticeZip day={day} />}
      </div>

      {gate.deck.open && <section aria-label="교안" className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-line-strong bg-paper px-5 py-4">
        <span aria-hidden className="text-2xl">📄</span>
        {day.deck_url ? (
          <a href={day.deck_url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink hover:text-mocha">
            {day.deck_name || '오늘 교안 열기'} ↗
          </a>
        ) : webPdf ? (
          <a href={webPdf} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink hover:text-mocha">
            교안 PDF ↗
          </a>
        ) : webFolder ? (
          <span className="min-w-0 flex-1 text-sm text-ink-soft">오늘 교안은 위 {classScreen ? '수업 화면' : '웹교안'}으로 봐요.</span>
        ) : (
          <span className="min-w-0 flex-1 text-sm text-mute">교안은 수업 전에 올라와요.</span>
        )}
        {day.html_url && !classScreen && (
          <a href={lectureIndex(day.html_url) ? lecturePassUrl(lectureIndex(day.html_url)!, { course: course.slug, day: day.day, key }) : day.html_url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
            웹교안 ↗
          </a>
        )}
      </section>}

      {/* CLS-69 · 2026-12-08 사용자 「갤러리 올리는건 가이드를 보고 해야하니까 가이드만 따로 모아서 링크」
          실습가이드·실습갤러리 두 칸을 실습 목록 하나로 — 가이드를 연 화면에서 결과물도 올리고 본다 */}
      <section aria-labelledby="labs" className="mt-6 scroll-mt-28 overflow-hidden rounded-2xl border border-line bg-paper">
        <h2 id="labs" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">
          📝 실습가이드{liveLabs ? (liveLabs.some((l) => l.period) ? ` ${liveLabs.length}개` : ` 실습 1~${liveLabs.length}`) : dayLessons[0] && label(dayLessons[0]) ? ` ${label(dayLessons[0])}~` : ''}
          <span className="ml-2 font-normal text-ink-soft">가이드를 열면 그 화면에서 결과물을 올리고 봐요</span>
        </h2>
        {live && liveLabs ? (
          <ol className="divide-y divide-line">
            {/* 미리 해 오는 가이드는 수업 화면에 없어서 목록 맨 위에 따로 남긴다(CLS-129) */}
            {dayLessons.filter((l) => /미리 해 오기/.test(l.title)).map((l) => (
              <LabRow key={l.id} href={coursePath(course.slug, key, l.number)} tag={label(l)} title={l.title} count={counts.get(l.number) ?? 0} locked={gate.locks(l.number)} />
            ))}
            {liveLabs.map((l) => (
              <LabRow key={`${l.code}-${l.slideNo}`} href={reviewHref(l.code, l.slideNo)} tag={`${l.period ? `${l.period} ` : ''}실습 ${l.labNo ?? ''}`} title={l.title} count={l.count} />
            ))}
          </ol>
        ) : dayLessons.length === 0 ? (
          <p className="px-5 py-4 text-sm text-mute">오늘 실습은 수업 중에 열려요.</p>
        ) : (
          <ol className="divide-y divide-line">
            {dayLessons.filter((l) => !qna.includes(l)).map((l) => (
              <LabRow key={l.id} href={coursePath(course.slug, key, l.number)} tag={label(l)} title={l.title} count={counts.get(l.number) ?? 0} locked={gate.locks(l.number)} />
            ))}
          </ol>
        )}
      </section>

      {(qna.length > 0 || PRE_SURVEY[`${course.slug}/${day.day}`]) && (
        <section aria-label="Q&A와 사전 설문 결과" className="mt-6 grid gap-3 sm:grid-cols-2">
          {qna.map((l) => (
            <Link key={l.id} href={coursePath(course.slug, key, l.number)} className="rounded-2xl border border-line-strong bg-paper px-5 py-5 hover:border-mocha">
              <b className="block text-ink">💬 Q&A 보기</b>
              <span className="mt-1 block text-sm text-ink-soft">{gate.locks(l.number) ? '🔒 설문을 보내면 열려요' : l.title.replace(/^Q&A:\s*/, '')}</span>
            </Link>
          ))}
          {PRE_SURVEY[`${course.slug}/${day.day}`] && (
            <Link href={resultsPath(course.slug, key, day.day)} className="rounded-2xl border border-line-strong bg-paper px-5 py-5 hover:border-mocha">
              <b className="block text-ink">📊 사전 설문 결과 보기</b>
              <span className="mt-1 block text-sm text-ink-soft">어떤 분들이 신청했고, 무엇을 궁금해했는지 볼 수 있어요</span>
            </Link>
          )}
        </section>
      )}

      {gate.guide.open && day.extras.some((x) => !isZip(x)) && (
        <section aria-labelledby="extras" className="mt-6 rounded-2xl border border-line bg-paper px-5 py-4">
          <h2 id="extras" className="text-sm font-bold text-ink">📚 추가 자료</h2>
          <ul className="mt-2 grid gap-1.5">
            {day.extras.filter((x) => !isZip(x)).map((x) => (
              <li key={x.url}>
                <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-sm text-mocha underline-offset-2 hover:underline">{x.label} ↗</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <MoreToDo items={more} />

      {!surveyTop && <div className="mt-6"><SurveyCard g={gate} slug={course.slug} day={day.day} accessKey={key} folded /></div>}

      {chat && (
        <section aria-labelledby="day-chat" className="mt-6 rounded-2xl border border-line bg-paper px-5 py-4">
          <h2 id="day-chat" className="text-sm font-bold text-ink">💬 그날 수업 채팅</h2>
          <p className="mt-0.5 text-xs text-mute">실시간 수업에서 오간 채팅이에요. 읽기만 할 수 있어요.</p>
          <ChatLogList lines={chat} className="mt-3" />
        </section>
      )}

      <nav aria-label="다른 차시" className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        {prev ? <Link href={dayPath(course.slug, key, prev.day)} className="text-ink-soft hover:text-mocha">← {prev.title}</Link> : <span />}
        {next ? <Link href={dayPath(course.slug, key, next.day)} className="text-ink-soft hover:text-mocha">{next.title} →</Link> : <span />}
      </nav>
    </PageContainer>
  );
}

function LabRow({ href, tag, title, count, locked = false }: { href: string; tag: string; title: string; count: number; locked?: boolean }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream">
        {tag && <span className="min-w-12 shrink-0 whitespace-nowrap text-xs font-bold text-mocha">{tag}</span>}
        <span className="min-w-0 flex-1 text-ink">{title}</span>
        {count > 0 && <span className="shrink-0 rounded-full bg-cream px-2.5 py-0.5 text-xs font-semibold text-ink">결과물 {count}</span>}
        {locked ? <span className="text-xs text-mute">🔒 잠김</span> : <span aria-hidden className="text-mute">›</span>}
      </Link>
    </li>
  );
}
