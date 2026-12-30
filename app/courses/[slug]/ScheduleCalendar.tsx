import Link from 'next/link';
import { DAY_KINDS, type ClassDay } from '@/lib/course/days';
import { calendarIcon, calendarLabel, calendarTopic, isSelfStudy, KIND_ICON, monthsBetween, SELF_STUDY_ICON } from '@/lib/course/calendar';

// CLS-104e: 전체 수업 일정을 달력으로. 수업이 있는 달만 한 달씩 그린다(서버에서 그려 JS 없이 보인다).
// 수업 날 칸은 그날 페이지로 가는 링크 · 「3주차 1일」처럼 짧은 이름 · 종류별 색 · 오늘은 테두리.
// CLS-104g: 휴강 칸은 빨간색, 글씨 한 단계 크게(사용자 「전체적으로 글씨가 좀 작은 느낌」).
// CLS-104f: 넓은 화면에선 이름 아래에 그날 주제를 세 줄까지 보여 준다(좁은 화면은 이름만).

const TONE: Record<ClassDay['kind'], string> = {
  class: 'bg-mocha-tint text-mocha-deep hover:bg-mocha hover:text-white',
  project: 'bg-cornflower-tint text-cornflower-deep hover:bg-cornflower hover:text-white',
  presentation: 'bg-rosetan-tint text-rosetan-deep hover:bg-rosetan hover:text-white',
  mentoring: 'bg-tendril-tint text-tendril-deep hover:bg-tendril hover:text-white',
  special: 'bg-viola-tint text-viola-deep hover:bg-viola hover:text-white',
  off: 'bg-[#fdeaea] text-[#c0392b]', // CLS-104g 휴강은 빨갛게
};

export default function ScheduleCalendar<D extends Pick<ClassDay, 'day' | 'summary' | 'kind'>>({ days, today, link, note = true }: { days: D[]; today: string; link: (d: D) => string; /** 학생에게 보이는 「바뀔 수 있어요」 안내 */ note?: boolean }) {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const months = monthsBetween(days.map((d) => d.day));
  return (
    <div className="grid gap-4">
      {months.map((ym) => {
        const [y, m] = ym.split('-').map(Number);
        const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
        const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
        const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
        while (cells.length % 7) cells.push(null);
        return (
          <section key={ym} data-month={ym} aria-label={`${y}년 ${m}월 수업 일정`}>
            <h3 className="mb-2 text-base font-bold text-ink">{y}년 {m}월</h3>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-mute sm:gap-1.5 sm:text-sm">
              {'일월화수목금토'.split('').map((w, i) => (
                <div key={w} className={`py-1 font-semibold ${i === 0 ? 'text-rosetan-deep' : ''}`}>{w}</div>
              ))}
              {cells.map((n, i) => {
                if (n === null) return <div key={`e${i}`} />;
                const key = `${ym}-${String(n).padStart(2, '0')}`;
                const d = byDay.get(key);
                const isToday = key === today;
                const ring = isToday ? 'ring-2 ring-mocha' : '';
                if (!d) {
                  return <div key={key} className={`min-h-12 rounded-lg p-1 text-left text-ink-soft sm:min-h-24 ${ring}`}>{n}</div>;
                }
                const body = (
                  <>
                    <span className="block font-bold tabular-nums sm:text-[15px]">{n}{isToday && <span className="ml-1 font-semibold">오늘</span>}</span>
                    <span className="mt-0.5 block truncate font-bold leading-tight sm:text-[15px]"><span aria-hidden className="mr-0.5">{calendarIcon(d)}</span>{calendarLabel(d)}</span>
                    {calendarTopic(d) && <span className="mt-1 hidden text-[13px] font-normal leading-snug opacity-90 [overflow-wrap:anywhere] sm:line-clamp-3">{calendarTopic(d)}</span>}
                  </>
                );
                return d.kind === 'off' ? (
                  <div key={key} title={`${key} ${DAY_KINDS.off}`} className={`min-h-12 rounded-lg p-1 text-left sm:min-h-24 ${TONE.off} ${ring}`}>{body}</div>
                ) : (
                  <Link key={key} href={link(d)} title={`${key} ${d.summary || DAY_KINDS[d.kind]}`}
                    aria-current={isToday ? 'date' : undefined}
                    className={`min-h-12 rounded-lg p-1.5 text-left transition-colors sm:min-h-24 ${TONE[d.kind]} ${ring}`}>
                    {body}
                  </Link>
                );
              })}
            </div>
          </section>
        );
      })}
      <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-mute sm:text-sm">
        {(Object.keys(DAY_KINDS) as ClassDay['kind'][]).filter((k) => days.some((d) => d.kind === k)).map((k) => (
          <span key={k} className="inline-flex items-center gap-1"><span className={`inline-block h-2.5 w-2.5 rounded-sm ${TONE[k].split(' ')[0]}`} />{KIND_ICON[k]} {DAY_KINDS[k]}</span>
        ))}
        {days.some(isSelfStudy) && <span className="inline-flex items-center gap-1">{SELF_STUDY_ICON} 자기주도학습일(TA)</span>}
        <span>날짜를 누르면 {note ? '그날 수업자료로 가요' : '그날 차시로 가요'}</span>
        {note && <span className="basis-full text-ink-soft">※ 일정과 주제는 운영 사정에 따라 바뀔 수 있어요. 바뀌면 공지와 이 달력에 먼저 반영할게요.</span>}
      </p>
    </div>
  );
}
