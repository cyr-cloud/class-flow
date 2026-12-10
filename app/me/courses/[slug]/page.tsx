import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BLOCK_KINDS, DAY_KINDS, periodText, seoulToday, splitDays } from '@/lib/course/days';
import { moveBlockAction, removeBlock } from '../dayActions';
import { AddBlockForm, AddDayForm, BlockForm } from '../dayUi';
import { getManagedCourse, listBlocks, listDays } from '@/lib/course/dayStore';
import { VISIBILITIES, courseShareUrl } from '@/lib/course/model';
import { createUserClient } from '@/lib/supabase/server';
import { requireTeacherPage } from '../guard';
import NotTeacher from '../NotTeacher';
import { MyCourseForm } from '../ui';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '수업 관리 — ClassFlow', robots: { index: false } };

// 강사 수업(과정) 페이지 (CLS-02·03·05·08·10). 노션 「학생 공유자료」를 강사가 고치는 곳
export default async function MyCoursePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ block?: string | string[]; new?: string }> }) {
  const { slug } = await params;
  const { block: openBlock, new: justMade } = await searchParams;
  if (!(await requireTeacherPage(`/me/courses/${slug}`))) return <NotTeacher />;
  const client = await createUserClient({ readOnly: true });
  const course = await getManagedCourse(client, slug);
  if (!course) notFound();
  const [days, blocks] = await Promise.all([listDays(client, course.id), listBlocks(client, course.id)]);
  const today = seoulToday(clock());
  const { focus, upcoming, past } = splitDays(days, today);
  const suggest = nextSuggestedDay(days.map((d) => d.day), course.starts_on ?? null, today);
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'http://127.0.0.1:3311';
  const shareUrl = courseShareUrl(site, course);
  const period = periodText(course.starts_on, course.ends_on);
  const firstStep = Boolean(justMade) && days.length === 0;

  return (
    <PageContainer className="py-16">
      <Link href="/me/courses" className="text-sm text-mute hover:text-mocha">← 내 수업</Link>
      <p className="eyebrow mt-3">{course.org || 'COURSE'}</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">{course.title}</h1>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-soft">
        {period && <span>{period}</span>}
        <span>{VISIBILITIES[course.visibility]}</span>
        <span>차시 {days.length}개</span>
      </p>

      <section aria-labelledby="student-link" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-4">
        <h2 id="student-link" className="text-sm font-bold text-ink">학생에게 보낼 링크</h2>
        {shareUrl ? (
          <p className="mt-2 break-all text-sm"><a href={shareUrl} className="text-mocha underline-offset-2 hover:underline">{shareUrl}</a></p>
        ) : (
          <p className="mt-2 text-sm text-ink-soft">지금은 「준비 중」이라 나만 볼 수 있어요. 자료를 채운 뒤 아래에서 공개 범위를 바꾸면 링크가 생겨요.</p>
        )}
        <Link href={`/courses/${course.slug}`} className="mt-3 inline-block rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
          학생 화면으로 보기
        </Link>
      </section>

      {/* 수업을 막 만들었으면 다음 할 일(첫 차시 만들기)을 맨 앞에 보여 준다 (CLS-41) */}
      {firstStep && (
        <section aria-labelledby="first-day" className="mt-6 rounded-2xl border-2 border-mocha bg-mocha-tint px-5 py-5">
          <p className="text-xs font-bold text-mocha">수업을 만들었어요 · 다음 단계</p>
          <h2 id="first-day" className="mt-1 text-lg font-bold text-ink">첫 차시 만들기</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">차시는 하루 수업이에요. 날짜를 고르면 그날의 교안 · 실습 · 갤러리를 넣는 차시 페이지로 바로 넘어가요.</p>
          <div className="mt-4"><AddDayForm slug={course.slug} suggest={suggest} /></div>
        </section>
      )}

      <section aria-labelledby="days" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="days" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">차시 <span className="font-normal text-mute">— 하루 수업 하나가 차시 하나</span></h2>
        {days.length === 0 ? (
          <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
            아직 차시가 없어요. {firstStep ? '위' : '아래'}에서 날짜를 고르면 교안 · 실습가이드 · 실습갤러리가 들어갈 차시 페이지가 생겨요.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {[focus, ...upcoming, ...past].filter((d) => d !== null).map((d) => (
              <li key={d.id}>
                <Link href={`/me/courses/${course.slug}/d/${d.day}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-gardenia">
                <span className="font-semibold tabular-nums text-ink">{d.title}</span>
                <span className="rounded-full bg-gardenia px-2 py-0.5 text-xs text-ink-soft">{DAY_KINDS[d.kind]}</span>
                {d === focus && <span className="rounded-full bg-mocha px-2 py-0.5 text-xs font-bold text-white">{d.day === today ? '오늘 수업' : d.day > today ? '다음 수업' : '최근 수업'}</span>}
                {d.live_code && <span className="rounded-full bg-ink px-2 py-0.5 text-xs font-bold text-white">🔴 실시간</span>}
                {!d.visible && <span className="text-xs text-mute">숨김</span>}
                {d.summary && <span className="min-w-0 basis-full text-sm text-ink-soft">{d.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!firstStep && (
          <div className="border-t border-line px-5 py-4">
            <AddDayForm slug={course.slug} suggest={suggest} />
          </div>
        )}
      </section>

      <section aria-labelledby="blocks" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="blocks" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">수업 홈 칸 <span className="font-normal text-mute">— 공지 · 링크 묶음 · 커리큘럼 · 추가 학습자료</span></h2>
        {blocks.length === 0 ? (
          <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
            노션 「학생 공유자료」 맨 위의 공지·링크 칸이에요. 「📌 수업 공지」부터 만들어 강의장·수업 시간·출결 안내를 적어 보세요.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {blocks.map((b, i) => (
              <li key={b.id} id={`block-${b.id}`}>
                <details open={openBlock === b.id} className="group">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-gardenia">
                    <span className="text-xs text-mute">{BLOCK_KINDS[b.kind]}</span>
                    <span className="min-w-0 flex-1 font-semibold text-ink">{b.title}</span>
                    {!b.visible && <span className="text-xs text-mute">숨김</span>}
                    {b.links.length > 0 && <span className="text-xs text-mute">링크 {b.links.length}</span>}
                    <span aria-hidden className="text-mute transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <div className="border-t border-line bg-cream px-5 py-4">
                    <BlockForm key={b.updated_at} slug={course.slug} block={b} />
                    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-3 text-xs">
                      {(['up', 'down'] as const).map((dir) => (
                        <form key={dir} action={moveBlockAction}>
                          <input type="hidden" name="slug" value={course.slug} />
                          <input type="hidden" name="id" value={b.id} />
                          <input type="hidden" name="dir" value={dir} />
                          <button disabled={dir === 'up' ? i === 0 : i === blocks.length - 1} className="rounded-full border border-line-strong px-3 py-1 text-ink-soft hover:border-mocha hover:text-mocha disabled:opacity-40">
                            {dir === 'up' ? '↑ 위로' : '↓ 아래로'}
                          </button>
                        </form>
                      ))}
                      <form action={removeBlock} className="ml-auto">
                        <input type="hidden" name="slug" value={course.slug} />
                        <input type="hidden" name="id" value={b.id} />
                        <button className="text-mute hover:text-mocha-deep">이 칸 지우기</button>
                      </form>
                    </div>
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line px-5 py-4">
          <AddBlockForm slug={course.slug} />
        </div>
      </section>

      <section aria-labelledby="info" className="mt-6 rounded-2xl border border-line-strong bg-paper px-5 py-5">
        <h2 id="info" className="mb-5 text-sm font-bold text-ink">수업 정보 고치기</h2>
        <MyCourseForm key={course.updated_at} course={course} />
      </section>
    </PageContainer>
  );
}

function clock() {
  return Date.now();
}

/** 「차시 추가」 날짜 기본값: 마지막 차시 다음 날 → 없으면 수업 시작일 → 없으면 오늘 */
function nextSuggestedDay(days: string[], startsOn: string | null, today: string): string {
  const last = [...days].sort().at(-1);
  if (!last) return startsOn ?? today;
  const d = new Date(`${last}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
