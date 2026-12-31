import 'server-only';
import { authConfig } from '@/lib/auth/config';
import { BANNED_MESSAGE, CONSENT_MESSAGE } from '@/lib/gallery/store';
import { createUserClient } from '@/lib/supabase/server';
import type { LaunchCard, LaunchDetail, LaunchMe, LaunchTab } from './model';

// 서비스 발사대(GAL-18) 읽기. 표는 막아 두고 DB 함수로만 읽는다. DB에 아직 없으면 null
async function read<T>(fn: string, args: object): Promise<T | null> {
  if (!authConfig()) return null;
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc(fn, args);
    return error ? null : (data as T | null);
  } catch { return null; }
}
export const listLaunches = (tab: LaunchTab, limit = 24, offset = 0) => read<{ total: number; items: LaunchCard[] }>('launch_list', { p_tab: tab, p_limit: limit, p_offset: offset });
export const getLaunch = (id: number) => read<LaunchDetail>('launch_get', { p_id: id });
export const myLaunch = () => read<LaunchMe>('launch_me', {});
type Why = { reason: string; detail: string }[];
export type AdminLaunch = LaunchCard & { url: string; reports: number; why: Why };
export type AdminReview = { id: number; launch: number; by: string; stuck: string; good: string; status: 'visible' | 'hidden'; reports: number; why: Why };
export const adminLaunches = () => read<{ launches: AdminLaunch[]; reviews: AdminReview[] }>('launch_admin', {});

export function launchError(e: { code?: string; message: string }): string {
  if (e.code === 'P0004') return BANNED_MESSAGE;
  if (e.code === 'P0005') return CONSENT_MESSAGE;
  if (e.code === 'P0001' || (e.code === '42501' && /요\.$/.test(e.message))) return e.message;
  if (e.code === '23514') return '글자 수와 주소를 다시 확인해 주세요.';
  return '저장하지 못했어요. 잠시 뒤 다시 해 주세요.';
}
