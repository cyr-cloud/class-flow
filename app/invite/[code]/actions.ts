'use server';
import { revalidatePath } from 'next/cache';
import { inviteCode } from '@/lib/invite/model';
import { createUserClient } from '@/lib/supabase/server';

export type InviteResult = { ok: boolean; message: string; amount?: number };

// 자격(가입 마침 · 14일 안 · 한 번만)은 DB use_invite가 판단한다
export async function acceptInvite(raw: string): Promise<InviteResult> {
  const code = inviteCode(raw);
  if (!code) return { ok: false, message: '쓸 수 없는 코드예요. 글자를 다시 확인해 주세요.' };
  const { data, error } = await (await createUserClient()).rpc('use_invite', { p_code: code });
  if (error) return { ok: false, message: error.code === 'P0001' || error.code === '42501' ? error.message : '받지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  revalidatePath('/me');
  return { ok: true, message: '받았어요!', amount: Number(data) };
}
