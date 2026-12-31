import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import type { AdminInvites, MyInvite } from './model';

/** 내 초대 코드와 현황. 코드가 없으면 DB가 만든다. DB 반영 전이거나 가입을 안 마쳤으면 null */
export async function readMyInvite(): Promise<MyInvite | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_invite');
  return error || !data ? null : (data as MyInvite);
}
export async function readAdminInvites(): Promise<AdminInvites | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('admin_invites');
  return error || !data ? null : (data as AdminInvites);
}
