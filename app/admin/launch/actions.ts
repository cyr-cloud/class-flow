'use server';
// 서비스 발사대 관리(GAL-18). 관리자만. 권한은 DB 함수가 다시 확인한다
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { createUserClient } from '@/lib/supabase/server';

export async function setLaunch(target: 'launch' | 'review', id: number, status: 'visible' | 'hidden'): Promise<{ ok: boolean; message: string }> {
  if ((target !== 'launch' && target !== 'review') || !Number.isSafeInteger(id) || (status !== 'visible' && status !== 'hidden')) return { ok: false, message: '잘못된 요청입니다.' };
  if ((await checkAdmin({ readOnly: false })).access !== 'admin') return { ok: false, message: '관리자만 할 수 있어요.' };
  const { data, error } = await (await createUserClient()).rpc('launch_admin_set', { p_target: target, p_id: id, p_status: status });
  if (error || data !== true) return { ok: false, message: '바꾸지 못했어요. 새로고침해 주세요.' };
  revalidatePath('/admin/launch'); revalidatePath('/launch');
  return { ok: true, message: status === 'hidden' ? '숨겼어요.' : '다시 보이게 했어요.' };
}
