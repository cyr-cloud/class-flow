'use server';
// 차시 레크레이션 저장과 시작 (CLS-148). 주강사와 관리자만: 실제 쓰기는 DB 정책(can_manage_course)이 막는다
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach, parseDate } from '@/lib/course/days';
import { getDay, getManagedCourse } from '@/lib/course/dayStore';
import { SLUG_PATTERN } from '@/lib/course/model';
import { cleanPlan } from '@/lib/play/model';
import { createPlay, dayPlay } from '@/lib/play/store';
import { createUserClient } from '@/lib/supabase/server';

export interface PlayFormState { saved?: boolean; message?: string }
const text = (form: FormData, name: string) => { const v = form.get(name); return typeof v === 'string' ? v : ''; };

async function managed(form: FormData) {
  const check = await checkAdmin({ readOnly: false }), slug = text(form, 'slug'), date = parseDate(text(form, 'day'));
  if (!check.userId || !canTeach(check.roles) || !SLUG_PATTERN.test(slug) || !date) return null;
  const client = await createUserClient(), course = await getManagedCourse(client, slug), day = course ? await getDay(client, course.id, date) : null;
  return course && day ? { client, course, day, userId: check.userId } : null;
}

export async function savePlayPlan(_prev: PlayFormState, form: FormData): Promise<PlayFormState> {
  const m = await managed(form), raw = text(form, 'plan');
  if (!m) return { message: '이 수업의 주강사만 할 수 있어요.' };
  let input: unknown = null;
  try { input = raw.length <= 60000 ? JSON.parse(raw) : null; } catch { input = null; }
  const parsed = cleanPlan(input);
  if (!parsed.ok) return { message: parsed.message };
  const { error } = await m.client.from('class_day_recreations').upsert({ day_id: m.day.id, plan: parsed.plan }, { onConflict: 'day_id' });
  if (error) return { message: '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  revalidatePath(`/me/courses/${m.course.slug}/d/${m.day.day}`);
  return { saved: true, message: '저장했어요.' };
}

/** 저장한 설정으로 새 판을 연다. 이미 열려 있으면 그 판으로 간다 */
export async function startPlay(form: FormData): Promise<void> {
  const m = await managed(form);
  if (!m) return;
  const screen = `/me/courses/${m.course.slug}/d/${m.day.day}/play`;
  if (!(await dayPlay(m.day.id))) {
    const { data } = await m.client.from('class_day_recreations').select('plan').eq('day_id', m.day.id).maybeSingle(), parsed = cleanPlan(data?.plan);
    if (!parsed.ok || !parsed.plan.items.length) return;
    await createPlay({ owner: m.userId, dayId: m.day.id, course: m.course.title, plan: parsed.plan, office: text(form, 'where') === 'office' });
  }
  redirect(screen);
}
