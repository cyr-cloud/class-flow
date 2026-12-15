import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { readSession } from '@/lib/live/server';
import { readTranscript, type OpsChat } from '@/lib/ops/chat';
import { canSeeOps, chatCountsOf, opsSession, type OpsSession } from '@/lib/ops/participation';
import { createUserClient } from '@/lib/supabase/server';
import PageContainer from '@/components/PageContainer';
import CourseDailyTable from '@/components/ops/CourseDailyTable';
import { buildCourseDaily, toPracticeDays } from '@/lib/ops/daily';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '수업 참여 현황 — ClassFlow', robots: { index: false, follow: false } };

// CLS-72 운영진 화면: 맡은 과정의 실시간 수업 참여도 · 학생별 참여 · 실습 결과물 · 채팅(보기 전용). 마을·가입자 정보는 없다.
// 어떤 과정이 보이는지는 DB(ops_courses·ops_days, course_operators)가 정한다.

type Course = { id: string; slug: string; title: string; org: string; starts_on: string | null; ends_on: string | null };
type Day = { id: string; day: string; title: string; live_code: string | null; past_live_codes: string[] | null };
type Row = { code: string; live: boolean; title: string; stats: OpsSession | null; chat: OpsChat | null };

const timeFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const pctText = (n: number | null) => (n === null ? '—' : `${n}%`);

async function sessionsOf(day: Day): Promise<Row[]> {
  const codes = [...(day.past_live_codes ?? [])].reverse();
  if (day.live_code) codes.unshift(day.live_code);
  const seen = new Set<string>();
  const rows: Row[] = [];
  for (const code of codes) {
    if (seen.has(code)) continue;
    seen.add(code);
    const [state, chat] = await Promise.all([readSession(code).catch(() => null), readTranscript(code)]);
    rows.push({
      code, live: code === day.live_code,
      title: state?.session.title || state?.session.pdfName || '제목 없는 수업',
      stats: state ? opsSession(state, chatCountsOf(chat?.messages ?? [])) : null,
      chat,
    });
  }
  return rows;
}

export default async function OpsPage() {
  const check = await checkAdmin();
  if (check.access === 'anonymous') redirect('/login?next=' + encodeURIComponent('/ops'));
  if (!canSeeOps(check.roles)) {
    return (
      <PageContainer width="narrow" className="py-20">
        <p className="eyebrow">OPS</p>
        <h1 className="mt-3 text-2xl font-bold text-ink">운영진만 볼 수 있는 화면이에요</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">지금 계정에는 운영 권한이 없어요. 권한이 필요하면 강사에게 가입한 이메일을 알려 주세요.</p>
        <Link href="/me" className="mt-8 inline-block rounded-full border border-line-strong px-5 py-2.5 text-sm text-ink-soft hover:border-mocha hover:text-mocha">마이페이지로</Link>
      </PageContainer>
    );
  }

  const client = await createUserClient({ readOnly: true });
  const { data: courseRows } = await client.rpc('ops_courses');
  const courses = (courseRows ?? []) as Course[];
  const blocks = await Promise.all(courses.map(async (c) => {
    const [{ data }, practiceRes] = await Promise.all([
      client.rpc('ops_days', { p_course: c.id }),
      client.rpc('ops_practice_daily', { p_course: c.id }),
    ]);
    const days = ((data ?? []) as Day[]).filter((d) => d.live_code || (d.past_live_codes ?? []).length > 0);
    const withRows = await Promise.all(days.map(async (d) => ({ day: d, rows: await sessionsOf(d) })));
    // CLS-80 일자별 한눈에: 복습 함수가 아직 DB에 없으면(오류) 실시간 수업 숫자만
    const daily = buildCourseDaily(
      withRows.map(({ day, rows }) => ({ day: day.day, title: day.title, sessions: rows.flatMap((r) => (r.stats ? [r.stats] : [])) })),
      practiceRes.error ? [] : toPracticeDays(practiceRes.data),
    );
    return { course: c, days: withRows, daily, practiceReady: !practiceRes.error };
  }));

  return (
    <PageContainer className="py-16">
      <p className="eyebrow">OPS</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">수업 참여 현황</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        맡은 과정의 날짜별 퀴즈 응답 · 실습 제출 · 복습 풀이를 한눈에 보고, 그 아래에서 실시간 수업마다 참여 인원, 학생별 참여, 퀴즈 응답, 실습 결과물, 채팅을 볼 수 있어요. 보기 전용이에요. 새로 고침하면 지금 기록으로 바뀌어요.
      </p>

      {blocks.length === 0 && <p className="mt-10 rounded-2xl border border-line bg-paper px-5 py-6 text-sm text-ink-soft">아직 맡은 과정이 없어요. 강사가 과정을 연결하면 여기에 보여요.</p>}

      {blocks.map(({ course, days, daily, practiceReady }) => (
        <section key={course.id} className="mt-10">
          <h2 className="text-lg font-semibold text-ink">{course.title}</h2>
          {course.org && <p className="text-xs text-mute">{course.org}</p>}
          <CourseDailyTable daily={daily} practiceReady={practiceReady} />
          {days.length === 0 && <p className="mt-3 text-sm text-mute">아직 열린 실시간 수업이 없어요.</p>}
          {days.map(({ day, rows }) => (
            <div key={day.id} className="mt-4 rounded-2xl border border-line bg-paper">
              <h3 className="border-b border-line px-4 py-3 font-medium text-ink">{day.title}</h3>
              {rows.map((r) => (
                <div key={r.code} className="border-b border-line px-4 py-4 last:border-b-0">
                  <p className="flex flex-wrap items-center gap-2 text-sm">
                    {r.live && <span className="rounded-full bg-mocha px-2 py-0.5 text-xs font-medium text-white">진행 중</span>}
                    <span className="font-medium text-ink">{r.title}</span>
                  </p>
                  {!r.stats ? (
                    <p className="mt-2 text-xs text-mute">기록이 없어요(보관 기간이 지났을 수 있어요).</p>
                  ) : (
                    <>
                      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {[
                          ['참여 인원', `${r.stats.studentCount}명`],
                          ['진행한 활동', `${r.stats.activitiesRun}개`],
                          ['평균 참여율', pctText(r.stats.averageParticipation)],
                          ['평균 정답률', pctText(r.stats.averageAccuracy)],
                          ['실습 결과물', `${r.stats.posts}개`],
                        ].map(([label, value]) => (
                          <div key={label} className="rounded-xl bg-cream px-3 py-2">
                            <dt className="text-xs text-mute">{label}</dt>
                            <dd className="mt-0.5 text-lg font-bold tabular-nums text-ink">{value}</dd>
                          </div>
                        ))}
                      </dl>
                      {r.stats.students.length > 0 && (
                        <details className="mt-3" open={r.live}>
                          <summary className="cursor-pointer text-sm text-mocha">학생별 참여 {r.stats.students.length}명 보기</summary>
                          <div className="mt-2 overflow-x-auto">
                            <table className="w-full min-w-[480px] text-sm">
                              <thead>
                                <tr className="text-xs text-mute">
                                  <th scope="col" className="px-2 py-1.5 text-left font-normal">이름</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">참여율</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">정답률</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">퀴즈</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">결과물</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">채팅</th>
                                </tr>
                              </thead>
                              <tbody>
                                {r.stats.students.map((st, i) => (
                                  <tr key={`${st.name}-${i}`} className="border-t border-line">
                                    <th scope="row" className={`px-2 py-1.5 text-left font-normal ${st.named ? 'text-ink' : 'text-mute'}`}>{st.name}</th>
                                    <td className={`px-2 py-1.5 text-right tabular-nums ${st.participation !== null && st.participation < 50 ? 'font-semibold text-mocha-deep' : ''}`}>{pctText(st.participation)}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{pctText(st.accuracy)}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{st.quizAnswered}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{st.posts}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{st.chats}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                            <p className="mt-1 text-xs text-mute">참여율 50% 미만은 진하게 표시해요. 이름을 적지 않은 학생은 「학생 1」처럼 보여요.</p>
                          </div>
                        </details>
                      )}
                      {r.stats.items.length > 0 && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-sm text-mocha">퀴즈 문항별 응답 {r.stats.items.length}개 보기</summary>
                          <div className="mt-2 overflow-x-auto">
                            <table className="w-full min-w-[480px] text-sm">
                              <thead>
                                <tr className="text-xs text-mute">
                                  <th scope="col" className="px-2 py-1.5 text-left font-normal">문항</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">응답</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">정답</th>
                                  <th scope="col" className="px-2 py-1.5 text-right font-normal">정답률</th>
                                </tr>
                              </thead>
                              <tbody>
                                {r.stats.items.map((it) => (
                                  <tr key={`${it.slideNo}-${it.no}`} className="border-t border-line">
                                    <th scope="row" className="px-2 py-1.5 text-left font-normal text-ink-soft"><span className="text-mute">{it.slideNo}쪽 {it.no}번</span> {it.question}</th>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{it.answered}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{it.correct ?? '설문'}</td>
                                    <td className="px-2 py-1.5 text-right tabular-nums">{pctText(it.rate)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </details>
                      )}
                      {r.stats.postList.length > 0 && (
                        <details className="mt-3">
                          <summary className="cursor-pointer text-sm text-mocha">실습 결과물 {r.stats.postList.length}개 보기</summary>
                          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                            {r.stats.postList.map((p, i) => (
                              <li key={i} className="rounded-xl border border-line px-3 py-2 text-sm">
                                <p className="text-xs text-mute">{p.lab || `${p.slideNo}쪽`} · {p.authorName}{p.likes > 0 && ` · ♥ ${p.likes}`}</p>
                                {p.imageUrl && (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={p.imageUrl} alt={`${p.authorName}의 결과물`} loading="lazy" className="mt-1.5 max-h-48 w-full rounded-lg object-contain bg-cream" />
                                )}
                                {p.description && <p className="mt-1.5 whitespace-pre-wrap break-words text-ink-soft">{p.description}</p>}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </>
                  )}
                  {r.chat && r.chat.messages.length > 0 && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-sm text-mocha">채팅 {r.chat.messages.length}개{r.chat.hasMore ? '(최근 100개)' : ''} 보기</summary>
                      <ol className="mt-2 max-h-96 overflow-y-auto rounded-xl bg-cream px-3 py-2 text-sm">
                        {r.chat.messages.map((m, i) => (
                          <li key={i} className="py-1">
                            <span className={`font-medium ${m.role === 'teacher' ? 'text-mocha-deep' : 'text-ink'}`}>{m.name}</span>
                            <span className="ml-1.5 text-xs text-mute">{timeFormat.format(new Date(m.createdAt))}</span>
                            <p className="whitespace-pre-wrap break-words text-ink-soft">{m.text}</p>
                          </li>
                        ))}
                      </ol>
                    </details>
                  )}
                </div>
              ))}
            </div>
          ))}
        </section>
      ))}
    </PageContainer>
  );
}
