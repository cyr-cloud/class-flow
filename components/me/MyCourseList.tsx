import Link from 'next/link';
import ScheduleCalendar from '@/app/courses/[slug]/ScheduleCalendar';
import ScheduleButton from './ScheduleButton';
import { periodText, type MyCourse } from '@/lib/course/days';
import { daysLeft, koreanDay, splitMyCourses, type CourseDay, type Dated } from '@/lib/course/myCourseList';

const SHORT_VISIBILITY = { draft: '준비 중', unlisted: '링크 공개', public: '공개' } as const;
/** 끝난 수업은 이만큼만 펼쳐 둔다 */
const ENDED_OPEN = 5;

/** 강사 「내 수업」: 할 수업은 큰 카드로 위에, 끝난 수업은 최근 순으로 아래에 */
export default function MyCourseList({ courses, days, today }: { courses: MyCourse[]; days: CourseDay[]; today: string }) {
  const { ahead, ended } = splitMyCourses(courses, days, today);
  return (
    <>
      {ahead.length > 0 && (
        <div className="px-5 py-5">
          <h3 className="text-sm font-bold text-ink">오늘과 다음 수업</h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {ahead.map((r) => <Ahead key={r.course.id} row={r} today={today} />)}
          </ul>
        </div>
      )}
      {ended.length > 0 && (
        <div className={ahead.length > 0 ? 'border-t border-line' : ''}>
          <h3 className="px-5 pt-4 text-sm font-bold text-ink">끝난 수업 {ended.length}개 <span className="font-normal text-mute">최근에 한 순서</span></h3>
          <ul className="mt-2 divide-y divide-line">{ended.slice(0, ENDED_OPEN).map((r) => <Ended key={r.course.id} row={r} today={today} />)}</ul>
          {ended.length > ENDED_OPEN && (
            <details className="group border-t border-line">
              <summary className="cursor-pointer px-5 py-3 text-sm font-medium text-mocha hover:bg-gardenia"><span className="group-open:hidden">나머지 {ended.length - ENDED_OPEN}개 더 보기</span><span className="hidden group-open:inline">접기</span></summary>
              <ul className="divide-y divide-line border-t border-line">{ended.slice(ENDED_OPEN).map((r) => <Ended key={r.course.id} row={r} today={today} />)}</ul>
            </details>
          )}
        </div>
      )}
    </>
  );
}

function Ahead({ row: { course: c, next, done, total, days }, today }: { row: Dated<MyCourse>; today: string }) {
  const now = next?.day === today, home = `/me/courses/${c.slug}`;
  return (
    <li className={`flex flex-col rounded-2xl border px-5 py-4 ${now ? 'border-mocha bg-mocha-tint' : 'border-line-strong bg-paper'}`}>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        {next ? <><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${now ? 'bg-mocha text-white' : 'bg-gardenia text-ink'}`}>{daysLeft(next.day, today)}</span><span className="font-medium text-ink">{koreanDay(next.day, today)}</span></> : <span className="rounded-full bg-gardenia px-2.5 py-0.5 text-xs font-bold text-ink">차시 준비 중</span>}
        <span className="ml-auto text-xs text-mute">{SHORT_VISIBILITY[c.visibility]}</span>
      </p>
      <Link href={home} className="mt-2 text-lg font-bold leading-snug text-ink [word-break:keep-all] hover:text-mocha">{c.title}</Link>
      <p className="mt-1 text-sm text-ink-soft">{[c.org, periodText(c.starts_on, c.ends_on)].filter(Boolean).join(', ')}</p>
      {total > 1 && (
        <div className="mt-3">
          <div className="h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true"><div className="h-full rounded-full bg-mocha" style={{ width: `${Math.round((done / total) * 100)}%` }} /></div>
          <p className="mt-1 text-xs text-ink-soft">차시 {total}개 중 {done}개 끝남</p>
        </div>
      )}
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Link href={next ? `${home}/d/${next.day}` : home} className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-mocha-deep">{!next ? '첫 차시 만들기' : now ? '오늘 차시 열기' : '다음 차시 열기'}</Link>
        {next && <Link href={home} className="rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">수업 전체 보기</Link>}
        {/* 차시가 하나뿐이면 달력이 필요 없다 */}
        {total > 1 && <ScheduleButton title={c.title} month={today.slice(0, 7)}><ScheduleCalendar days={days} today={today} link={(d) => `${home}/d/${d.day}`} note={false} /></ScheduleButton>}
      </div>
    </li>
  );
}

function Ended({ row: { course: c, last, total }, today }: { row: Dated<MyCourse>; today: string }) {
  return (
    <li>
      <Link href={`/me/courses/${c.slug}`} className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 px-5 py-3 hover:bg-gardenia">
        <span className="basis-full text-xs tabular-nums text-mute sm:w-36 sm:basis-auto sm:text-sm">{koreanDay(last!.day, today)}</span>
        <span className="min-w-0 flex-1 font-medium text-ink [word-break:keep-all]">{c.title}</span>
        <span className="text-xs text-mute">{[total > 1 ? `차시 ${total}개` : '', SHORT_VISIBILITY[c.visibility]].filter(Boolean).join(', ')}</span>
      </Link>
    </li>
  );
}
