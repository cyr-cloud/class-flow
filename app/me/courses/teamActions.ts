'use server';
// CLS-102 수업 팀(보조강사 · 운영매니저) 넣고 빼기. 주강사 · 관리자만 — 강사 여부는 여기서, 수업 주인 여부는 DB 함수가 본다.
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach } from '@/lib/course/days';
import { getManagedCourse } from '@/lib/course/dayStore';
import { SLUG_PATTERN } from '@/lib/course/model';
import { addMember, removeMember } from '@/lib/course/team';
import { createUserClient } from '@/lib/supabase/server';

export type TeamFormState = { saved?: boolean; message?: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function managed(slug: unknown) {
  const check = await checkAdmin({ readOnly: false });
  if (!check.userId || !canTeach(check.roles)) return null;
  if (typeof slug !== 'string' || !SLUG_PATTERN.test(slug)) return null;
  const client = await createUserClient();
  const course = await getManagedCourse(client, slug);
  return course ? { client, course } : null;
}

function refresh(slug: string) {
  revalidatePath(`/me/courses/${slug}`);
  revalidatePath('/me');
}

export async function addTeamMember(_prev: TeamFormState, form: FormData): Promise<TeamFormState> {
  const m = await managed(form.get('slug'));
  if (!m) return { message: '이 수업의 주강사만 할 수 있어요.' };
  const r = await addMember(m.client, m.course.id, form.get('email'), form.get('role'));
  if (r.ok) refresh(m.course.slug);
  return { saved: r.ok, message: r.message };
}

export async function removeTeamMember(form: FormData): Promise<void> {
  const m = await managed(form.get('slug'));
  const userId = form.get('user_id');
  if (!m || typeof userId !== 'string' || !UUID.test(userId)) return;
  await removeMember(m.client, m.course.id, userId);
  refresh(m.course.slug);
}
