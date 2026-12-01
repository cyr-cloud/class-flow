'use server';
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { FEEDBACK_STATUS } from '@/lib/feedback';
import { createUserClient } from '@/lib/supabase/server';

// 우편함 처리 표시 (GAME-62). 권한은 DB 함수가 다시 확인한다.
export async function setFeedback(form: FormData): Promise<void> {
  if ((await checkAdmin({ readOnly: false })).access !== 'admin') return;
  const id = Number(form.get('id')), status = String(form.get('status'));
  if (!Number.isSafeInteger(id) || !Object.hasOwn(FEEDBACK_STATUS, status)) return;
  await (await createUserClient()).rpc('admin_feedback_set', { p_id: id, p_status: status });
  revalidatePath('/admin/feedback');
}
