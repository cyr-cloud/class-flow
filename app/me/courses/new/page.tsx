import type { Metadata } from 'next';
import { tabMetadata } from '@/lib/share/tabs';
import Link from 'next/link';
import { requireTeacherPage } from '../guard';
import NotTeacher from '../NotTeacher';
import { MyCourseForm } from '../ui';
import PageContainer from '@/components/PageContainer';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = tabMetadata('courses', '새 수업 — ClassFlow');

export default async function NewMyCourse() {
  if (!(await requireTeacherPage('/me/courses/new'))) return <NotTeacher />;
  return (
    <PageContainer width="read" className="py-16">
      <Link href="/me#my-courses" className="text-sm text-mute hover:text-mocha">← 내 수업</Link>
      <p className="eyebrow mt-3">NEW COURSE</p>
      <h1 className="mt-2 text-2xl font-bold text-ink">새 수업 만들기</h1>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        수업 하나에 여러 차시(하루 수업)가 들어가요. 수업을 만들면 바로 첫 차시를 만들고, 차시마다 교안 · 실습 · 갤러리를 넣어요.
        처음엔 「준비 중」이라 나만 보여요.
      </p>
      <div className="mt-8"><MyCourseForm /></div>
    </PageContainer>
  );
}
