import { dayLabel, type CourseDaily } from '@/lib/ops/daily';

// CLS-80 /ops 과정마다 맨 위 「일자별 한눈에」: 날짜 표 + 학생별 날짜 표(펼치기). 보기 전용, 서버에서 그린다.

const pct = (v: number | null) => (v === null ? '—' : `${v}%`);
const num = (v: number) => (v > 0 ? String(v) : '—');

export default function CourseDailyTable({ daily, practiceReady }: { daily: CourseDaily; practiceReady: boolean }) {
  if (daily.rows.length === 0) return null;
  const dates = daily.rows.map((r) => r.day);
  return (
    <div className="mt-4 rounded-2xl border border-line bg-paper px-4 py-4">
      <h3 className="font-medium text-ink">일자별 한눈에</h3>
      <p className="mt-1 text-xs text-mute">
        실시간 퀴즈 응답 · 실습 제출은 그날 실시간 수업 기록, 복습은 배움 오솔길에서 맞힌 단계 수예요.
        {practiceReady ? ' 복습은 그 과정 실시간 수업에 로그인해서 들어온 학생만 세요.' : ' 복습 기록은 아직 연결 전이에요.'}
      </p>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-xs text-mute">
              <th scope="col" className="px-2 py-1.5 text-left font-normal">날짜</th>
              <th scope="col" className="px-2 py-1.5 text-right font-normal">참여 인원</th>
              <th scope="col" className="px-2 py-1.5 text-right font-normal">퀴즈 응답</th>
              <th scope="col" className="px-2 py-1.5 text-right font-normal">평균 참여율</th>
              <th scope="col" className="px-2 py-1.5 text-right font-normal">실습 제출</th>
              <th scope="col" className="px-2 py-1.5 text-right font-normal">복습한 학생</th>
              <th scope="col" className="px-2 py-1.5 text-right font-normal">복습 단계</th>
            </tr>
          </thead>
          <tbody>
            {daily.rows.map((r) => (
              <tr key={r.day} className="border-t border-line">
                <th scope="row" className="px-2 py-1.5 text-left font-normal">
                  <span className="tabular-nums text-ink">{dayLabel(r.day)}</span>
                  <span className="ml-2 text-xs text-mute">{r.title ?? '수업 없는 날'}</span>
                </th>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.live ? `${r.live.students}명` : '—'}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.live ? num(r.live.quizAnswers) : '—'}</td>
                <td className={`px-2 py-1.5 text-right tabular-nums ${r.live?.averageParticipation != null && r.live.averageParticipation < 50 ? 'font-semibold text-mocha-deep' : ''}`}>{r.live ? pct(r.live.averageParticipation) : '—'}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.live ? num(r.live.posts) : '—'}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{r.practice.students > 0 ? `${r.practice.students}명` : '—'}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{num(r.practice.solved)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {daily.students.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm text-mocha">학생별 일자 표 {daily.students.length}명 보기</summary>
          <p className="mt-2 text-xs text-mute">칸마다 퀴즈 응답 · 실습 제출 · 복습 단계 순서예요. 회색 칸은 그날 실시간 수업 기록이 없는 날이에요.</p>
          <div className="mt-2 overflow-x-auto">
            <table className="text-sm">
              <thead>
                <tr className="text-xs text-mute">
                  <th scope="col" className="sticky left-0 bg-paper px-2 py-1.5 text-left font-normal">이름</th>
                  {dates.map((d) => (
                    <th key={d} scope="col" className="whitespace-nowrap px-2 py-1.5 text-center font-normal tabular-nums">{dayLabel(d)}</th>
                  ))}
                  <th scope="col" className="whitespace-nowrap px-2 py-1.5 text-center font-normal">합계</th>
                </tr>
              </thead>
              <tbody>
                {daily.students.map((s) => (
                  <tr key={s.name} className="border-t border-line">
                    <th scope="row" className={`sticky left-0 whitespace-nowrap bg-paper px-2 py-1.5 text-left font-normal ${s.named ? 'text-ink' : 'text-mute'}`}>{s.name}</th>
                    {dates.map((d) => {
                      const c = s.byDay[d];
                      return (
                        <td key={d} className={`whitespace-nowrap px-2 py-1.5 text-center tabular-nums ${c?.live ? 'text-ink-soft' : 'bg-cream text-mute'}`}>
                          {c ? `${c.quiz} · ${c.posts} · ${c.practice}` : '—'}
                        </td>
                      );
                    })}
                    <td className="whitespace-nowrap px-2 py-1.5 text-center font-medium tabular-nums text-ink">{`${s.total.quiz} · ${s.total.posts} · ${s.total.practice}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {daily.unnamedLive > 0 && <p className="mt-1 text-xs text-mute">이름을 적지 않고 참여한 학생 {daily.unnamedLive}명(날짜마다 센 값)은 수업마다 달라 이 표에서 뺐어요. 아래 날짜별 기록에는 있어요.</p>}
        </details>
      )}
    </div>
  );
}
