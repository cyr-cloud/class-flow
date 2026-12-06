import type { Metadata } from 'next';
import Link from 'next/link';
import { requireTeacherPage } from '../guard';
import NotTeacher from '../NotTeacher';
import { MyCourseForm } from '../ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '새 과정 — ClassFlow', robots: { index: false } };

export default async function NewMyCourse() {
  if (!(await requireTeacherPage('/me/courses/new'))) return <NotTeacher />;
  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-16">
      <Link href="/me#my-courses" className="text-sm text-mute hover:text-mocha">← 내 과정</Link>
      <p className="eyebrow mt-3">NEW COURSE</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">새 과정 만들기</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        노션의 「학생 공유자료」 페이지 하나가 과정 하나예요. 만든 뒤 과정 페이지에서 수업 날짜마다 자료를 넣어요.
        처음엔 「준비 중」이라 나만 보여요.
      </p>
      <div className="mt-8"><MyCourseForm /></div>
    </main>
  );
}
