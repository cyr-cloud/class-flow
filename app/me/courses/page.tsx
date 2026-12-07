import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { dayTitle, periodText } from '@/lib/course/days';
import { listMyCourses } from '@/lib/course/dayStore';
import { createUserClient } from '@/lib/supabase/server';
import { requireTeacherPage } from './guard';
import NotTeacher from './NotTeacher';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '내 수업 — ClassFlow', robots: { index: false } };

const SHORT_VISIBILITY = { draft: '준비 중', unlisted: '링크 공개', public: '공개' } as const;

// 강사 첫 화면 (CLS-40). 머리말 「강사」·홈 강사 카드가 여기로 온다.
// 만든 수업이 없으면 바로 「수업 만들기」로 보낸다 → 만들고 나면 「첫 차시 만들기」(CLS-41).
export default async function MyCourses() {
  if (!(await requireTeacherPage('/me/courses'))) return <NotTeacher />;
  const courses = await listMyCourses(await createUserClient({ readOnly: true }));
  if (courses.length === 0) redirect('/me/courses/new');
  const quick = quickCode();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <p className="eyebrow">TEACHER</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-ink">내 수업</h1>
        <Link href="/me/courses/new" className="rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">+ 수업 만들기</Link>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">수업을 고르면 차시(하루 수업)마다 교안 · 실습 · 갤러리를 넣고, 학생에게 보낼 링크를 받을 수 있어요.</p>

      <ul className="mt-8 divide-y divide-line overflow-hidden rounded-2xl border border-line-strong bg-paper">
        {courses.map((c) => (
          <li key={c.id}>
            <Link href={`/me/courses/${c.slug}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 hover:bg-gardenia">
              <span className="min-w-0 flex-1 text-[15px] font-bold text-ink">{c.title}</span>
              <span className="text-xs text-mute">{SHORT_VISIBILITY[c.visibility]}</span>
              <span className="basis-full text-sm text-ink-soft">
                {[c.org, periodText(c.starts_on, c.ends_on), `차시 ${c.day_count}개`, c.next_day ? `다음 수업 ${dayTitle(c.next_day)}` : ''].filter(Boolean).join(' · ')}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm text-ink-soft">
        수업 준비 없이 PDF 하나로 바로 시작하려면{' '}
        <Link href={`/teacher/${quick}`} className="font-medium text-mocha underline-offset-2 hover:underline">바로 수업 열기 →</Link>
      </p>
    </main>
  );
}

/** 교안 없이 바로 여는 실시간 수업 코드 */
function quickCode() {
  return Math.random().toString(36).slice(2, 8);
}
