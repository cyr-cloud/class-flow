import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { DAY_KINDS, dayPath, parseDate } from '@/lib/course/days';
import { getDay, getManagedCourse, getNote, listDayLessons } from '@/lib/course/dayStore';
import { coursePath } from '@/lib/course/model';
import { createUserClient } from '@/lib/supabase/server';
import { detachLessonFromDay, endDayLive, removeDay, startDayLive } from '../../../dayActions';
import { DayForm, DayLessonForm, NoteForm } from '../../../dayUi';
import { requireTeacherPage } from '../../../guard';
import NotTeacher from '../../../NotTeacher';
import { DayPlay } from '../../../DayPlay';
import { DaySurvey } from '../../../DaySurvey';
import { DayRewardBox } from '../../../DayRewardBox';
import { dayRewardView } from '@/lib/live/dayReward';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '차시 관리 — ClassFlow', robots: { index: false } };

// 강사 차시 페이지 (CLS-10·12). 노션 날짜 페이지(26.11.03.Tue)를 고치는 곳: 교안 · 실습 · 추가 자료 · 강사 메모
export default async function MyDayPage({ params }: { params: Promise<{ slug: string; day: string }> }) {
  const { slug, day: rawDay } = await params;
  const date = parseDate(rawDay);
  if (!date) notFound();
  if (!(await requireTeacherPage(`/me/courses/${slug}/d/${date}`))) return <NotTeacher />;
  const client = await createUserClient({ readOnly: true });
  const course = await getManagedCourse(client, slug);
  if (!course) notFound();
  const day = await getDay(client, course.id, date);
  if (!day) notFound();
  const [lessons, note, check, reward] = await Promise.all([listDayLessons(client, day.id), getNote(client, course.id, day.id), checkAdmin(), dayRewardView(day.id).catch(() => null)]);
  // 실습가이드 글쓰기는 아직 관리자 화면에만 있다(강사용 편집기는 다음 작업)
  const isAdmin = check.access === 'admin';

  return (
    <PageContainer className="py-16">
      <Link href={`/me/courses/${course.slug}`} className="text-sm text-mute hover:text-mocha">← {course.title}</Link>
      <p className="eyebrow mt-3">{DAY_KINDS[day.kind]}{day.time_text ? `, ${day.time_text}` : ''}</p>
      <h1 className="mt-2 text-2xl font-bold tabular-nums text-ink">{day.title}</h1>
      {day.summary && <p className="mt-2 text-ink-soft">{day.summary}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={dayPath(course.slug, null, day.day)} className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
          학생 화면으로 보기
        </Link>
        <Link href={`/me/courses/${course.slug}/d/${day.day}/survey`} className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
          설문 받은 답 보기
        </Link>
        {!day.visible && <span className="rounded-full bg-gardenia px-3 py-1.5 text-xs text-ink-soft">숨김 — 학생에게 안 보여요</span>}
      </div>

      {/* 실시간 수업 (CLS-42): 시작하면 이 차시에 코드가 붙고, 공유 링크로 들어온 학생에게 「실시간 수업 들어가기」가 뜬다 */}
      <section aria-labelledby="live" className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border-2 border-ink bg-paper px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 id="live" className="text-sm font-bold text-ink">{day.live_code ? '🔴 실시간 수업 중' : '실시간 수업'}</h2>
          <p className="mt-1 text-sm text-ink-soft">
            {day.live_code
              ? <>학생은 수업 링크에서 「실시간 수업 들어가기」로 들어와 내가 넘기는 대로 같이 봐요. 참여 코드 <code className="rounded bg-gardenia px-1.5 py-0.5 text-ink">{day.live_code}</code></>
              : '시작하면 수업 링크를 연 학생에게 「실시간 수업 들어가기」가 떠요. 따로 코드를 알려 줄 필요가 없어요.'}
          </p>
        </div>
        <form action={startDayLive}>
          <input type="hidden" name="slug" value={course.slug} />
          <input type="hidden" name="day" value={day.day} />
          <button className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">{day.live_code ? '강사 화면 열기 →' : '▶ 실시간 수업 시작'}</button>
        </form>
        {day.live_code && (
          <form action={endDayLive}>
            <input type="hidden" name="slug" value={course.slug} />
            <input type="hidden" name="id" value={day.id} />
            <input type="hidden" name="day" value={day.day} />
            <button className="text-sm text-mute hover:text-mocha-deep">수업 끝내기</button>
          </form>
        )}
      </section>

      {/* 참여 보상 (CLS-139): 실시간 수업을 끝낸 뒤에만 */}
      {reward && <DayRewardBox slug={course.slug} day={day.day} dayId={day.id} title={course.title} studentPath={dayPath(course.slug, course.access_key ?? null, day.day)} people={reward.people} given={reward.given} claimed={reward.claimed} />}

      <DayPlay client={client} slug={course.slug} day={day} />

      <DaySurvey client={client} slug={course.slug} day={day} />

      <section aria-labelledby="practice" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="practice" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">📝 실습가이드, 🖼️ 실습갤러리</h2>
        {lessons.length === 0 ? (
          <p className="px-5 py-4 text-sm text-ink-soft">아직 붙인 실습이 없어요. 실습 하나가 학생 화면의 실습가이드 한 줄과 갤러리 한 칸이 돼요.</p>
        ) : (
          <ul className="divide-y divide-line">
            {lessons.map((l) => (
              <li key={l.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3">
                {l.code && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-bold text-white">{l.code}</span>}
                <span className="min-w-0 flex-1 text-[15px] font-semibold text-ink">{l.title}</span>
                <span className="text-xs text-mute">실습 {l.number}</span>
                {isAdmin && <Link href={`/admin/courses/${course.id}/lessons/${l.id}`} className="text-sm text-mocha hover:underline">가이드 쓰기</Link>}
                <Link href={coursePath(course.slug, null, l.number)} className="text-sm text-ink-soft hover:text-mocha">학생 화면</Link>
                <form action={detachLessonFromDay}>
                  <input type="hidden" name="slug" value={course.slug} />
                  <input type="hidden" name="lesson_id" value={l.id} />
                  <input type="hidden" name="day_id" value={day.id} />
                  <input type="hidden" name="day" value={day.day} />
                  <button className="text-xs text-mute hover:text-mocha-deep" title="실습과 결과물은 남고 이 차시에서만 빠져요">차시에서 빼기</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line px-5 py-4">
          <DayLessonForm slug={course.slug} dayId={day.id} day={day.day} />
        </div>
      </section>

      <section aria-labelledby="day-info" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-5">
        <h2 id="day-info" className="mb-5 text-sm font-bold text-ink">교안과 차시 정보</h2>
        <DayForm key={day.updated_at} slug={course.slug} day={day} />
      </section>

      <section aria-labelledby="note-title" className="mt-6 rounded-2xl border border-dashed border-line-strong bg-cream px-5 py-5">
        <h2 id="note-title" className="mb-3 text-sm font-bold text-ink">🔒 강사 메모 <span className="font-normal text-mute">— 학생에게 안 보여요</span></h2>
        <NoteForm slug={course.slug} dayId={day.id} day={day.day} body={note} />
      </section>

      <form action={removeDay} className="mt-10 border-t border-line pt-4">
        <input type="hidden" name="slug" value={course.slug} />
        <input type="hidden" name="id" value={day.id} />
        <input type="hidden" name="day" value={day.day} />
        <button className="text-xs text-mute hover:text-mocha-deep">이 차시 지우기 (붙인 실습과 결과물은 남아요)</button>
      </form>
    </PageContainer>
  );
}
