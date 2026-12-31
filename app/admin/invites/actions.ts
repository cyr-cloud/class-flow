'use server';
// 홍보용 초대 코드 만들기, 켜고 끄기 (GAL-17). 관리자만. DB 함수가 한 번 더 막는다.
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { createUserClient } from '@/lib/supabase/server';

export type SaveInput = { code: string; label: string; amount: number; max: number | null; until: string | null; active: boolean };
export async function saveInvite(i: SaveInput): Promise<{ ok: boolean; message: string }> {
  if ((await checkAdmin({ readOnly: false })).access !== 'admin') return { ok: false, message: '관리자만 할 수 있어요.' };
  if (!Number.isInteger(i.amount) || (i.max !== null && (!Number.isInteger(i.max) || i.max < 1 || i.max > 100000)) || (i.until !== null && !/^\d{4}-\d{2}-\d{2}$/.test(i.until))) return { ok: false, message: '숫자와 날짜를 다시 확인해 주세요.' };
  const { data, error } = await (await createUserClient()).rpc('admin_invite_save', { p_code: String(i.code).normalize('NFC'), p_label: String(i.label), p_amount: i.amount, p_max: i.max, p_until: i.until, p_active: i.active === true });
  if (error) return { ok: false, message: error.code === 'P0001' ? error.message : '저장하지 못했어요. 다시 눌러 주세요.' };
  revalidatePath('/admin/invites');
  return { ok: true, message: `「${data}」를 저장했어요.` };
}
