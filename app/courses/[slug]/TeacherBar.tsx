import Link from 'next/link';
import { getManagedCourse } from '@/lib/course/dayStore';
import { createUserClient } from '@/lib/supabase/server';

// CLS-143 강사가 학생용 수업 페이지를 열었을 때 맨 위에 뜨는 줄. 위쪽 「강사」 탭이 켜져 있어도 이 페이지는 학생 화면이라 헷갈린다.
// 고칠 수 있는 사람(주강사 · 관리자)에게만 나오고, 확인하지 못하면 아무것도 그리지 않는다.
export async function TeacherBar({ slug, day }: { slug: string; day?: string }) {
  const course = await createUserClient({ readOnly: true }).then((client) => getManagedCourse(client, slug)).catch(() => null);
  return course ? <TeacherBarView slug={course.slug} day={day} /> : null;
}

export function TeacherBarView({ slug, day }: { slug: string; day?: string }) {
  return (
    <aside aria-label="강사 안내" className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-mocha bg-mocha-tint px-5 py-3.5">
      <p className="min-w-0 flex-1 basis-56 text-ink">
        <b className="block text-[15px]">👀 학생에게 보이는 화면이에요</b>
        <span className="text-sm text-ink-soft">이 안내는 강사님에게만 보여요. 자료 공개와 수업 설정은 관리 화면에서 바꿔요.</span>
      </p>
      <Link href={`/me/courses/${slug}${day ? `/d/${day}` : ''}`} className="shrink-0 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white hover:bg-mocha-deep">
        {day ? '이 차시 관리하기' : '이 수업 관리하기'} →
      </Link>
    </aside>
  );
}
