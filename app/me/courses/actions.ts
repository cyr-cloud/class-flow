'use server';
// 강사 마이페이지 수업 만들기·고치기 (CLS-01·02). Next가 Origin을 검사하고, 여기서 강사 여부를 보고, DB RLS가 한 번 더 막는다.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach, parseMyCourseInput } from '@/lib/course/days';
import { createMyCourse, updateMyCourse } from '@/lib/course/dayStore';
import { createUserClient } from '@/lib/supabase/server';

export interface MyCourseFormState {
  message?: string;
  errors?: Record<string, string>;
  saved?: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function teacherClient() {
  const check = await checkAdmin({ readOnly: false });
  if (!check.userId || !canTeach(check.roles)) throw new Error('강사 계정만 할 수 있어요.');
  return createUserClient();
}

export async function saveMyCourse(_prev: MyCourseFormState, form: FormData): Promise<MyCourseFormState> {
  const f: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === 'string' && v.length <= 2000) f[k] = v;
  const parsed = parseMyCourseInput(f);
  if (!parsed.ok) return { errors: parsed.errors, message: '입력을 확인해 주세요.' };
  const client = await teacherClient();
  const id = f.id && UUID.test(f.id) ? f.id : null;
  const result = id ? await updateMyCourse(client, id, parsed.value) : await createMyCourse(client, parsed.value);
  if (!result.ok) return { message: result.message, errors: result.field ? { [result.field]: result.message } : undefined };
  revalidatePath('/me');
  if (!id) redirect(`/me/courses/${parsed.value.slug}?new=1`);
  revalidatePath(`/me/courses/${parsed.value.slug}`);
  return { saved: true, message: '저장했어요.' };
}
