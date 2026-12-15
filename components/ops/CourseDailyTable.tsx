import type { ReactNode } from 'react';
import { dayLabel, studentsOn, type CourseDaily, type DailyRow } from '@/lib/ops/daily';

// CLS-80 /ops 과정마다 맨 위 「일자별 한눈에」. 보기 전용, 서버에서 그린다.
// 2026-12-15 사용자 「가독성이 별로야」「일자별로 한번더 눌러서 들어가면 학생별로 퀴즈응답, 실습 제출, 복습단계 표로」
// → 날짜 줄을 누르면 그날 학생별 표가 펼쳐진다(details). 여러 날을 한 칸에 몰아 넣던 학생×날짜 표는 뺐다.

const COLS = 'grid grid-cols-[minmax(11rem,1.6fr)_repeat(6,minmax(4.5rem,1fr))_7.5rem] items-center gap-x-2';
const pct = (v: number | null) => (v === null ? '—' : `${v}%`);
const count = (v: number, unit = '') => (v > 0 ? `${v}${unit}` : '—');

function Cell({ children, strong = false, warn = false }: { children: ReactNode; strong?: boolean; warn?: boolean }) {
  return <span className={`text-right tabular-nums ${warn ? 'font-semibold text-mocha-deep' : strong ? 'font-semibold text-ink' : 'text-ink-soft'}`}>{children}</span>;
}

function DaySummary({ r }: { r: DailyRow }) {
  const low = r.live?.averageParticipation != null && r.live.averageParticipation < 50;
  return (
    <>
      <span className="flex min-w-0 items-baseline gap-2">
        <span className="shrink-0 font-semibold tabular-nums text-ink">{dayLabel(r.day)}</span>
        <span className="truncate text-xs text-mute">{r.title ?? '수업 없는 날'}</span>
      </span>
      <Cell>{r.live ? `${r.live.students}명` : '—'}</Cell>
      <Cell strong>{r.live ? count(r.live.quizAnswers) : '—'}</Cell>
      <Cell warn={low}>{r.live ? pct(r.live.averageParticipation) : '—'}</Cell>
      <Cell strong>{r.live ? count(r.live.posts) : '—'}</Cell>
      <Cell>{count(r.practice.students, '명')}</Cell>
      <Cell strong>{count(r.practice.solved)}</Cell>
    </>
  );
}

function DayStudents({ daily, r }: { daily: CourseDaily; r: DailyRow }) {
  const rows = studentsOn(daily, r.day);
  const sum = rows.reduce((a, s) => ({ quiz: a.quiz + s.quiz, posts: a.posts + s.posts, practice: a.practice + s.practice }), { quiz: 0, posts: 0, practice: 0 });
  return (
    <div className="mx-3 mb-4 mt-1 rounded-xl border border-line bg-cream/60 px-4 py-3">
      <p className="text-sm font-medium text-ink">{dayLabel(r.day)} 학생별 기록 <span className="font-normal text-mute">{rows.length}명</span></p>
      <table className="mt-2 w-full max-w-2xl text-sm">
        <thead>
          <tr className="border-b border-line-strong text-xs text-mute">
            <th scope="col" className="py-2 pr-2 text-left font-normal">이름</th>
            <th scope="col" className="w-24 px-2 py-2 text-right font-normal">퀴즈 응답</th>
            <th scope="col" className="w-24 px-2 py-2 text-right font-normal">실습 제출</th>
            <th scope="col" className="w-24 py-2 pl-2 text-right font-normal">복습 단계</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.name} className="border-b border-line last:border-b-0">
              <th scope="row" className={`py-2 pr-2 text-left font-normal ${s.named ? 'text-ink' : 'text-mute'}`}>
                {s.name}
                {!s.live && <span className="ml-2 text-xs text-mute">수업 기록 없음</span>}
              </th>
              {[s.quiz, s.posts, s.practice].map((v, i) => (
                <td key={i} className={`px-2 py-2 text-right tabular-nums last:pr-0 ${v > 0 ? 'font-medium text-ink' : 'text-mute'}`}>{v}</td>
              ))}
            </tr>
          ))}
        </tbody>
        {rows.length > 1 && (
          <tfoot>
            <tr className="border-t border-line-strong text-xs text-mute">
              <th scope="row" className="py-2 pr-2 text-left font-normal">합계</th>
              <td className="px-2 py-2 text-right tabular-nums">{sum.quiz}</td>
              <td className="px-2 py-2 text-right tabular-nums">{sum.posts}</td>
              <td className="py-2 pl-2 text-right tabular-nums">{sum.practice}</td>
            </tr>
          </tfoot>
        )}
      </table>
      {r.unnamedLive > 0 && <p className="mt-2 text-xs text-mute">이름을 적지 않고 참여한 학생 {r.unnamedLive}명은 이 표에 없어요. 아래 그날 수업 기록에서 「학생 1」처럼 볼 수 있어요.</p>}
    </div>
  );
}

export default function CourseDailyTable({ daily, practiceReady }: { daily: CourseDaily; practiceReady: boolean }) {
  if (daily.rows.length === 0) return null;
  return (
    <div className="mt-4 rounded-2xl border border-line bg-paper py-4">
      <div className="px-4">
        <h3 className="font-semibold text-ink">일자별 한눈에</h3>
        <p className="mt-1 text-xs leading-relaxed text-mute">
          「학생 보기」를 누르면 그날 학생별 퀴즈 응답 · 실습 제출 · 복습 단계가 열려요. 복습 단계는 배움 오솔길에서 맞힌 단계 수예요.
          {practiceReady ? ' 복습은 그 과정 실시간 수업에 로그인해서 들어온 학생만 세요.' : ' 복습 기록은 아직 연결 전이에요.'}
        </p>
      </div>
      <div className="mt-3 overflow-x-auto">
        <div className="min-w-[720px]">
          <div className={`${COLS} border-b border-line-strong px-4 pb-2 text-xs text-mute`}>
            <span>날짜</span>
            <span className="text-right">참여 인원</span>
            <span className="text-right">퀴즈 응답</span>
            <span className="text-right">평균 참여율</span>
            <span className="text-right">실습 제출</span>
            <span className="text-right">복습한 학생</span>
            <span className="text-right">복습 단계</span>
            <span />
          </div>
          {daily.rows.map((r) => {
            const people = studentsOn(daily, r.day).length;
            if (people === 0) {
              return (
                <div key={r.day} className={`${COLS} border-b border-line px-4 py-3 text-sm last:border-b-0`}>
                  <DaySummary r={r} />
                  <span />
                </div>
              );
            }
            return (
              <details key={r.day} className="group border-b border-line last:border-b-0">
                <summary className={`${COLS} cursor-pointer list-none px-4 py-3 text-sm hover:bg-cream group-open:bg-cream [&::-webkit-details-marker]:hidden`}>
                  <DaySummary r={r} />
                  <span className="flex justify-end">
                    <span className="rounded-full border border-line-strong bg-paper px-3 py-1 text-xs text-ink-soft group-hover:border-mocha group-hover:text-mocha group-open:border-mocha group-open:bg-mocha group-open:text-white group-open:group-hover:border-mocha-deep group-open:group-hover:bg-mocha-deep group-open:group-hover:text-white">
                      <span className="group-open:hidden">학생 {people}명 보기</span>
                      <span className="hidden group-open:inline">접기</span>
                    </span>
                  </span>
                </summary>
                <DayStudents daily={daily} r={r} />
              </details>
            );
          })}
        </div>
      </div>
    </div>
  );
}
