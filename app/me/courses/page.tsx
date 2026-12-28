import type { Metadata } from 'next';
import { tabMetadata } from '@/lib/share/tabs';
import { redirect } from 'next/navigation';
import { listMyCourses } from '@/lib/course/dayStore';
import { createUserClient } from '@/lib/supabase/server';
import { requireTeacherPage } from './guard';
import NotTeacher from './NotTeacher';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = tabMetadata('courses', '내 수업 — ClassFlow');

// 강사 입구 (CLS-40). 머리말 「강사」·홈 강사 카드가 여기로 온다.
// 내 수업 목록은 마이페이지 「내 수업」 한 곳에만 둔다(CLS-68 중복 정리) — 여기는 길만 나눈다:
// 강사가 아니면 강사 신청, 만든 수업이 없으면 「수업 만들기」, 있으면 마이페이지 「내 수업」.
export default async function MyCourses() {
  if (!(await requireTeacherPage('/me/courses'))) return <NotTeacher />;
  const courses = await listMyCourses(await createUserClient({ readOnly: true }));
  redirect(courses.length === 0 ? '/me/courses/new' : '/me#my-courses');
}
