'use server';
import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/auth/admin';
import { createUserClient } from '@/lib/supabase/server';

// 캐릭터·마을 열기/닫기 (GAME-46). 권한은 DB 함수가 다시 확인한다.
export async function setGameOpen(open: boolean): Promise<{ ok: boolean; message: string }> {
  if (typeof open !== 'boolean') return { ok: false, message: '값을 확인해 주세요.' };
  const { access } = await checkAdmin({ readOnly: false });
  if (access !== 'admin') return { ok: false, message: '관리자만 할 수 있어요.' };
  const { error } = await (await createUserClient()).rpc('admin_set_game_open', { p_open: open });
  if (error) return { ok: false, message: '바꾸지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  revalidatePath('/admin/game');
  return { ok: true, message: open ? '열었어요. 동의와 닉네임을 마친 회원이 쓸 수 있어요.' : '닫았어요. 회원에게는 점검 중으로 보이고, 모은 캐릭터와 의상은 그대로 있어요.' };
}
