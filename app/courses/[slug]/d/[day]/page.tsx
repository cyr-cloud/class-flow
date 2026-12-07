import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { DAY_KINDS, dayPath, lectureIndex, liveWebDeck, parseDate } from '@/lib/course/days';
import { hasLecturePdf } from '@/lib/lecture/hasLecturePdf';
import { lecturePassUrl } from '@/lib/lecture/passUrl';
import { daysForViewer } from '@/lib/course/dayStore';
import { coursePath } from '@/lib/course/model';
import { lessonPostCounts } from '@/lib/gallery/store';
import { createUserClient } from '@/lib/supabase/server';
import { dayLive, reviewHref } from '@/lib/live/dayLive';
import { loadCourse } from '../../../data';
import { VisibilityNote } from '../../../ui';
import { DeckEmbed, LiveJoin } from '../../deck';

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
  return { title: `${data.day.title} · ${data.course.title} — ClassFlow`, robots: { index: data.course.visibility === 'public' } };
}

// 학생 차시 페이지 (CLS-13·42). 노션 날짜 페이지처럼: 맨 위 교안, 아래 두 칸 📝 실습가이드 | 🖼️ 실습갤러리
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
  const live = await dayLive(day.id).catch(() => null);
  const liveLabs = live?.labs.length ? live.labs : null;
  const label = (l: { code?: string | null; number: number }) => l.code || `실습 ${l.number}`;
  // PDF 칸이 비어도 웹교안 폴더에 lecture.pdf가 있으면 그것을 교안으로 보여 준다(CLS-63c)
  const webFolder = liveWebDeck(day.html_url);
  const webPdf = !day.deck_url && webFolder && await hasLecturePdf(webFolder.split('/')[2]).catch(() => false)
    ? lecturePassUrl(`${webFolder}lecture.pdf`, { course: course.slug, day: day.day, key })
    : null;

  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:py-14">
      <VisibilityNote course={course} />
      <Link href={coursePath(course.slug, key)} className="mt-4 inline-block text-sm text-mute hover:text-mocha">← {course.title}</Link>
      <p className="eyebrow mt-3">{DAY_KINDS[day.kind]}{day.time_text ? ` · ${day.time_text}` : ''}</p>
      <h1 className="mt-2 text-2xl font-bold tabular-nums text-ink sm:text-3xl">{day.title}</h1>
      {day.summary && <p className="mt-2 leading-relaxed text-ink-soft">{day.summary}</p>}
      {!day.visible && <p className="mt-3 text-xs text-mute">숨긴 차시예요. 강사에게만 보여요.</p>}

      {/* 공유 링크로 들어오면 교안이 바로 보이고, 실시간 수업 중이면 강사 화면을 따라간다 (CLS-42) */}
      <div className="mt-6 grid gap-3">
        <LiveJoin day={day} />
        {live && !live.live && (
          <Link href={reviewHref(live.code)} className="flex items-center gap-3 rounded-2xl border border-line-strong bg-paper px-5 py-4 hover:border-mocha">
            <span aria-hidden className="text-xl">▶</span>
            <span className="min-w-0 flex-1">
              <b className="block text-[15px] text-ink">수업 화면 다시 보기 · 복습하기</b>
              <span className="text-sm text-ink-soft">그날 수업 교안을 혼자 넘겨 보고, 내 퀴즈 답과 실습 결과물을 이어서 봐요</span>
            </span>
            <span aria-hidden className="text-xl text-mute">›</span>
          </Link>
        )}
        <DeckEmbed day={day} course={course.slug} accessKey={key} />
      </div>

      <section aria-label="교안" className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-line-strong bg-paper px-5 py-4">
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
          <span className="min-w-0 flex-1 text-sm text-ink-soft">오늘 교안은 위 웹교안으로 봐요.</span>
        ) : (
          <span className="min-w-0 flex-1 text-sm text-mute">교안은 수업 전에 올라와요.</span>
        )}
        {day.html_url && (
          <a href={lectureIndex(day.html_url) ? lecturePassUrl(lectureIndex(day.html_url)!, { course: course.slug, day: day.day, key }) : day.html_url} target="_blank" rel="noopener noreferrer" className="rounded-full border border-line-strong px-3.5 py-1.5 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">
            웹교안 ↗
          </a>
        )}
      </section>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <section aria-labelledby="guides" className="overflow-hidden rounded-2xl border border-line bg-paper">
          <h2 id="guides" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">
            📝 실습가이드{liveLabs ? ` 실습 1~${liveLabs.length}` : dayLessons[0] ? ` ${label(dayLessons[0])}~` : ''}
          </h2>
          {live && liveLabs ? (
            <ol className="divide-y divide-line">
              {liveLabs.map((l) => (
                <li key={l.slideNo}>
                  <Link href={reviewHref(live.code, l.slideNo)} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream">
                    <span className="w-12 shrink-0 text-xs font-bold text-mocha">실습 {l.labNo ?? ''}</span>
                    <span className="min-w-0 flex-1 text-ink">{l.title}</span>
                    <span aria-hidden className="text-mute">›</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : dayLessons.length === 0 ? (
            <p className="px-5 py-4 text-sm text-mute">오늘 실습은 수업 중에 열려요.</p>
          ) : (
            <ol className="divide-y divide-line">
              {dayLessons.map((l) => (
                <li key={l.id}>
                  <Link href={coursePath(course.slug, key, l.number)} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream">
                    <span className="w-12 shrink-0 text-xs font-bold text-mocha">{label(l)}</span>
                    <span className="min-w-0 flex-1 text-ink">{l.title}</span>
                    <span aria-hidden className="text-mute">›</span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section aria-labelledby="galleries" className="overflow-hidden rounded-2xl border border-line bg-paper">
          <h2 id="galleries" className="border-b border-line bg-gardenia px-5 py-3 text-sm font-bold text-ink">
            🖼️ 실습갤러리{liveLabs ? ` 실습 1~${liveLabs.length}` : dayLessons[0] ? ` ${label(dayLessons[0])}~` : ''}
          </h2>
          {live && liveLabs ? (
            <ol className="divide-y divide-line">
              {liveLabs.map((l) => (
                <li key={l.slideNo}>
                  <Link href={reviewHref(live.code, l.slideNo, true)} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream">
                    <span className="w-12 shrink-0 text-xs font-bold text-mocha">실습 {l.labNo ?? ''}</span>
                    <span className="min-w-0 flex-1 truncate text-ink">{l.title}</span>
                    <span className={`shrink-0 text-xs ${l.count ? 'font-semibold text-ink' : 'text-mute'}`}>{l.count ? `결과물 ${l.count}` : '첫 결과물 올리기'}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : dayLessons.length === 0 ? (
            <p className="px-5 py-4 text-sm text-mute">실습이 열리면 여기에 결과물을 올려요.</p>
          ) : (
            <ol className="divide-y divide-line">
              {dayLessons.map((l) => {
                const n = counts.get(l.number) ?? 0;
                return (
                  <li key={l.id}>
                    <Link href={`${coursePath(course.slug, key, l.number)}#posts`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-cream">
                      <span className="w-12 shrink-0 text-xs font-bold text-mocha">{label(l)}</span>
                      <span className="min-w-0 flex-1 truncate text-ink">{l.title}</span>
                      <span className={`shrink-0 text-xs ${n ? 'font-semibold text-ink' : 'text-mute'}`}>{n ? `결과물 ${n}` : '첫 결과물 올리기'}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      {day.extras.length > 0 && (
        <section aria-labelledby="extras" className="mt-6 rounded-2xl border border-line bg-paper px-5 py-4">
          <h2 id="extras" className="text-sm font-bold text-ink">📚 추가 자료</h2>
          <ul className="mt-2 grid gap-1.5">
            {day.extras.map((x) => (
              <li key={x.url}>
                <a href={x.url} target="_blank" rel="noopener noreferrer" className="text-sm text-mocha underline-offset-2 hover:underline">{x.label} ↗</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      <nav aria-label="다른 차시" className="mt-10 flex items-center justify-between gap-3 border-t border-line pt-4 text-sm">
        {prev ? <Link href={dayPath(course.slug, key, prev.day)} className="text-ink-soft hover:text-mocha">← {prev.title}</Link> : <span />}
        {next ? <Link href={dayPath(course.slug, key, next.day)} className="text-ink-soft hover:text-mocha">{next.title} →</Link> : <span />}
      </nav>
    </main>
  );
}
