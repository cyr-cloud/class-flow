'use server';
// CLS-106 차시마다 「학생에게 채팅 기록 공개」 켜고 끄기(기본 끔). 주강사 · 관리자만 — 실제 쓰기는 class_days 쓰기 정책(can_manage_course)이 막는다.
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach } from '@/lib/course/days';
import { getManagedCourse } from '@/lib/course/dayStore';
import { SLUG_PATTERN } from '@/lib/course/model';
import { createUserClient } from '@/lib/supabase/server';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function setDayChatPublic(form: FormData): Promise<void> {
  const slug = form.get('slug'), dayId = form.get('day_id'), on = form.get('on') === '1';
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug) || typeof dayId !== 'string' || !UUID.test(dayId)) return;
  const check = await checkAdmin({ readOnly: false });
  if (!check.userId || !canTeach(check.roles)) return;
  const client = await createUserClient();
  const course = await getManagedCourse(client, slug);
  if (!course) return;
  await client.from('class_days').update({ chat_public: on }).eq('id', dayId).eq('course_id', course.id);
  revalidatePath(`/me/courses/${slug}`);
}
