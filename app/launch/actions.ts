'use server';
// 서비스 발사대(GAL-18) 쓰기. 누가 할 수 있는지와 연료 계산은 DB 함수가 정한다
import { revalidatePath } from 'next/cache';
import { LAUNCH_REASONS, launchPath, parseLaunch, parseLaunchId, parseLaunchReview } from '@/lib/launch/model';
import { launchError } from '@/lib/launch/store';
import { createUserClient } from '@/lib/supabase/server';

export type LaunchDone = { ok: true; id?: number; fuel?: number; paid?: boolean } | { ok: false; message: string; field?: string };
const bad = { ok: false as const, message: '잘못된 요청입니다.' };
async function member() {
  const client = await createUserClient(), { data } = await client.auth.getUser();
  return { client, user: data.user };
}
const login = { ok: false as const, message: '로그인이 끝났어요. 다시 로그인해 주세요.' };
const fresh = (id: number) => { revalidatePath('/launch'); revalidatePath(launchPath(id)); };

export async function saveLaunch(id: number | null, input: unknown): Promise<LaunchDone> {
  if (id !== null && !parseLaunchId(id)) return bad;
  const { client, user } = await member();
  if (!user) return login;
  const v = parseLaunch(input, user.id);
  if (!v.ok) return v;
  const { data, error } = await client.rpc('launch_save', { p_id: id, p: v.value });
  if (error) return { ok: false, message: launchError(error) };
  fresh(Number(data));
  return { ok: true, id: Number(data) };
}
export async function deleteLaunch(id: number): Promise<LaunchDone> {
  if (!parseLaunchId(id)) return bad;
  const { client, user } = await member();
  if (!user) return login;
  const { data, error } = await client.rpc('launch_delete', { p_id: id });
  if (error || data !== true) return { ok: false, message: '지우지 못했어요. 새로고침해 주세요.' };
  fresh(id);
  return { ok: true };
}
export async function reviewLaunch(id: number, input: unknown): Promise<LaunchDone> {
  if (!parseLaunchId(id)) return bad;
  const v = parseLaunchReview(input);
  if (!v.ok) return v;
  const { client, user } = await member();
  if (!user) return login;
  const { data, error } = await client.rpc('launch_review', { p_id: id, p_result: v.value.result, p_stuck: v.value.stuck, p_good: v.value.good });
  if (error) return { ok: false, message: launchError(error) };
  fresh(id);
  return { ok: true, ...(data as { paid: boolean; fuel: number }) };
}
export async function helpedLaunch(id: number, review: number): Promise<LaunchDone> {
  if (!parseLaunchId(id) || !parseLaunchId(review)) return bad;
  const { client, user } = await member();
  if (!user) return login;
  const { error } = await client.rpc('launch_helped', { p_review: review });
  if (error) return { ok: false, message: launchError(error) };
  fresh(id);
  return { ok: true };
}
export async function askLaunch(id: number): Promise<LaunchDone> {
  if (!parseLaunchId(id)) return bad;
  const { client, user } = await member();
  if (!user) return login;
  const { data, error } = await client.rpc('launch_ask', { p_id: id });
  if (error) return { ok: false, message: launchError(error) };
  fresh(id);
  return { ok: true, fuel: Number(data) };
}
export async function fixLaunch(id: number, body: string): Promise<LaunchDone> {
  if (!parseLaunchId(id) || typeof body !== 'string') return bad;
  const { client, user } = await member();
  if (!user) return login;
  const { error } = await client.rpc('launch_fix', { p_id: id, p_body: body.slice(0, 1000) });
  if (error) return { ok: false, message: launchError(error) };
  fresh(id);
  return { ok: true };
}
export async function reportLaunch(target: 'launch' | 'review', id: number, reason: string, detail: string): Promise<LaunchDone> {
  if ((target !== 'launch' && target !== 'review') || !parseLaunchId(id) || !LAUNCH_REASONS.some((r) => r.value === reason)) return { ok: false, message: '신고 이유를 골라 주세요.' };
  const { client, user } = await member();
  if (!user) return login;
  const { data, error } = await client.rpc('launch_report', { p_target: target, p_id: id, p_reason: reason, p_detail: String(detail ?? '').slice(0, 300) });
  if (error) return { ok: false, message: launchError(error) };
  return data === true ? { ok: true } : { ok: false, message: '내가 쓴 것이거나 이미 숨겨진 글은 신고할 수 없어요.' };
}
/** 「써 보러 가기」를 누른 수. 로그인하지 않아도 센다 */
export async function visitLaunch(id: number): Promise<void> {
  if (parseLaunchId(id)) await (await createUserClient()).rpc('launch_visit', { p_id: id });
}
