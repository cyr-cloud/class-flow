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

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '과정 관리 — ClassFlow', robots: { index: false } };

// 강사 과정 페이지 (CLS-02·03·05·08·10). 노션 「학생 공유자료」를 강사가 고치는 곳
export default async function MyCoursePage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ block?: string | string[] }> }) {
  const { slug } = await params;
  const openBlock = (await searchParams).block;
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

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <Link href="/me#my-courses" className="text-sm text-mute hover:text-mocha">← 내 과정</Link>
      <p className="eyebrow mt-3">{course.org || 'COURSE'}</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">{course.title}</h1>
      <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-soft">
        {period && <span>{period}</span>}
        <span>{VISIBILITIES[course.visibility]}</span>
        <span>일자 {days.length}개</span>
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

      <section aria-labelledby="days" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="days" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">수업 일자</h2>
        {days.length === 0 ? (
          <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
            아직 일자가 없어요. 아래에서 날짜를 고르면 노션 날짜 페이지처럼 교안 · 실습가이드 · 실습갤러리가 들어갈 일자 페이지가 생겨요.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {[focus, ...upcoming, ...past].filter((d) => d !== null).map((d) => (
              <li key={d.id}>
                <Link href={`/me/courses/${course.slug}/d/${d.day}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 hover:bg-gardenia">
                <span className="font-semibold tabular-nums text-ink">{d.title}</span>
                <span className="rounded-full bg-gardenia px-2 py-0.5 text-xs text-ink-soft">{DAY_KINDS[d.kind]}</span>
                {d === focus && <span className="rounded-full bg-mocha px-2 py-0.5 text-xs font-bold text-white">다음 수업</span>}
                {!d.visible && <span className="text-xs text-mute">숨김</span>}
                {d.summary && <span className="min-w-0 basis-full text-sm text-ink-soft">{d.summary}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line px-5 py-4">
          <AddDayForm slug={course.slug} suggest={suggest} />
        </div>
      </section>

      <section aria-labelledby="blocks" className="mt-6 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        <h2 id="blocks" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">과정 홈 칸 <span className="font-normal text-mute">— 공지 · 링크 묶음 · 커리큘럼 · 추가 학습자료</span></h2>
        {blocks.length === 0 ? (
          <p className="px-5 py-5 text-sm leading-relaxed text-ink-soft">
            노션 「학생 공유자료」 맨 위의 공지·링크 칸이에요. 「📌 과정 공지」부터 만들어 강의장·수업 시간·출결 안내를 적어 보세요.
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
        <h2 id="info" className="mb-5 text-sm font-bold text-ink">과정 정보 고치기</h2>
        <MyCourseForm key={course.updated_at} course={course} />
      </section>
    </main>
  );
}

function clock() {
  return Date.now();
}

/** 「일자 추가」 날짜 기본값: 마지막 일자 다음 날 → 없으면 과정 시작일 → 없으면 오늘 */
function nextSuggestedDay(days: string[], startsOn: string | null, today: string): string {
  const last = [...days].sort().at(-1);
  if (!last) return startsOn ?? today;
  const d = new Date(`${last}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
