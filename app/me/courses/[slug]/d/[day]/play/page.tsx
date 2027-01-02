import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { parseDate } from '@/lib/course/days';
import { getDay, getManagedCourse } from '@/lib/course/dayStore';
import { dayPlay, renewHost } from '@/lib/play/store';
import { createUserClient } from '@/lib/supabase/server';
import { requireTeacherPage } from '../../../../guard';
import NotTeacher from '../../../../NotTeacher';
import Host from '@/components/play/Host';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '레크레이션 진행 — ClassFlow', robots: { index: false } };
// 레크레이션 강사 큰 화면 (CLS-148)
export default async function PlayHostPage({ params }: { params: Promise<{ slug: string; day: string }> }) {
  const { slug, day: raw } = await params, date = parseDate(raw);
  if (!date) notFound();
  if (!(await requireTeacherPage(`/me/courses/${slug}/d/${date}/play`))) return <NotTeacher />;
  const client = await createUserClient({ readOnly: true }), course = await getManagedCourse(client, slug), day = course ? await getDay(client, course.id, date) : null;
  if (!course || !day) notFound();
  const back = `/me/courses/${course.slug}/d/${day.day}#play`, [me, code, h] = [await checkAdmin(), await dayPlay(day.id), await headers()];
  const host = code && me.userId ? await renewHost(code, me.userId, day.id) : null;
  if (!code || !host) redirect(back);
  const name = h.get('x-forwarded-host') ?? h.get('host') ?? '', origin = `${/^(localhost|127\.)/.test(name) ? 'http' : 'https'}://${name}`;
  return <Host code={code} host={host} joinUrl={`${origin}/play/${code}`} backHref={back} />;
}
