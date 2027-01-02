'use server';
// 팀 페이지 쓰기 (CLS-21). 로그인한 본인 세션으로 DB 함수를 부르고, 권한은 그 함수가 확인한다.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { cleanAccessKey, SLUG_PATTERN } from '@/lib/course/model';
import { DOC_MAX, ENTER_ERRORS, isDocKey, isTeamIcon, teamPath, UUID } from '@/lib/course/teamPages';
import { createUserClient } from '@/lib/supabase/server';

const text = (form: FormData, name: string) => { const v = form.get(name); return typeof v === 'string' ? v.trim() : ''; };
export type EnterState = { message?: string };

/** 팀 만들기(mode=new) 또는 참여 코드로 들어가기(mode=join) */
export async function enterTeam(_prev: EnterState, form: FormData): Promise<EnterState> {
  const slug = text(form, 'slug'), key = cleanAccessKey(text(form, 'key')), project = text(form, 'project'), join = text(form, 'mode') === 'join';
  if (!SLUG_PATTERN.test(slug) || !UUID.test(project)) return { message: ENTER_ERRORS.project };
  const client = await createUserClient();
  const { data, error } = await client.rpc('team_enter', {
    p_slug: slug, p_key: key, p_project: project, p_member: text(form, 'member'), p_name: join ? null : text(form, 'name'), p_code: join ? text(form, 'code') : null,
  });
  const result = data as { ok?: boolean; team?: string; error?: string } | null;
  if (error || !result?.ok || !result.team) return { message: ENTER_ERRORS[result?.error ?? ''] ?? '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  revalidatePath(teamPath(slug, null));
  redirect(teamPath(slug, key, result.team));
}

export async function leaveTeam(form: FormData): Promise<void> {
  const slug = text(form, 'slug'), key = cleanAccessKey(text(form, 'key')), team = text(form, 'team');
  if (!SLUG_PATTERN.test(slug) || !UUID.test(team)) return;
  await (await createUserClient()).rpc('team_leave', { p_team: team });
  redirect(teamPath(slug, key));
}

export async function renameTeam(_prev: EnterState, form: FormData): Promise<EnterState & { saved?: boolean }> {
  const team = text(form, 'team');
  if (!UUID.test(team)) return { message: '팀을 찾지 못했어요.' };
  const { data, error } = await (await createUserClient()).rpc('team_rename', { p_team: team, p_name: text(form, 'name') });
  if (error || data !== 'ok') return { message: ENTER_ERRORS[String(data)] ?? '바꾸지 못했어요. 잠시 뒤 다시 눌러 주세요.' };
  revalidatePath('/courses/[slug]/team/[team]', 'page');
  return { saved: true };
}

/** 팀 아이콘 바꾸기. 저장했으면 빈 글, 아니면 안내 */
export async function setTeamIcon(team: string, icon: string): Promise<string> {
  if (!UUID.test(team) || typeof icon !== 'string' || !isTeamIcon(icon)) return '이 그림은 쓸 수 없어요. 다른 그림을 골라 주세요.';
  const { data, error } = await (await createUserClient()).rpc('team_set_icon', { p_team: team, p_icon: icon });
  if (error || data !== 'ok') return data === 'denied' ? '이 팀의 아이콘을 바꿀 수 없어요. 로그인한 계정을 확인해 주세요.' : '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.';
  revalidatePath('/courses/[slug]/team/[team]', 'page');
  return '';
}

export type SaveResult = { ok: true; version: number } | { ok: false; message: string } | { ok: false; conflict: { body: string; version: number; by: string } };

export async function saveTeamDoc(team: string, key: string, body: string, version: number): Promise<SaveResult> {
  if (!UUID.test(team) || !isDocKey(key) || typeof body !== 'string' || !Number.isInteger(version)) return { ok: false, message: '저장하지 못했어요.' };
  if (body.length > DOC_MAX) return { ok: false, message: `한 칸에 ${DOC_MAX.toLocaleString()}자까지 쓸 수 있어요.` };
  const { data, error } = await (await createUserClient()).rpc('team_doc_save', { p_team: team, p_key: key, p_body: body, p_version: version });
  const r = data as { ok?: boolean; version?: number; conflict?: boolean; body?: string; by?: string; error?: string } | null;
  if (error || !r) return { ok: false, message: '저장하지 못했어요. 쓴 글은 그대로 있으니 잠시 뒤 다시 눌러 주세요.' };
  if (r.conflict) return { ok: false, conflict: { body: r.body ?? '', version: r.version ?? 0, by: r.by ?? '' } };
  if (!r.ok) return { ok: false, message: r.error === 'denied' ? '이 팀의 글을 고칠 수 없어요. 로그인한 계정을 확인해 주세요.' : '저장하지 못했어요.' };
  revalidatePath('/courses/[slug]/team/[team]', 'page');
  return { ok: true, version: r.version ?? version + 1 };
}

/** 고치는 중 표시. false면 다른 사람이 먼저 고치고 있다 */
export async function touchTeamDoc(team: string, key: string, on: boolean): Promise<boolean> {
  if (!UUID.test(team) || !isDocKey(key)) return false;
  const { data } = await (await createUserClient()).rpc('team_doc_touch', { p_team: team, p_key: key, p_on: on });
  return data === true;
}
