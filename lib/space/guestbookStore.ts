import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import type { CommentKind, GuestEntry, SocialKind, VillageComment } from './guestbook';

// 마을 방명록 · 좋아요 · 댓글 (GAME-210). 권한·한도는 DB 함수가 확인한다. P0001은 사용자에게 보여 줄 글
const say = (e: { code?: string; message: string }, fallback: string) => (e.code === 'P0001' ? e.message : fallback);

export async function listGuestbook(): Promise<GuestEntry[] | null> {
  const { data, error } = await (await createUserClient()).rpc('village_guest_list');
  return error || !Array.isArray(data) ? null : (data as GuestEntry[]);
}
export async function addGuest(body: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('village_guest_add', { p_body: body });
  return error ? say(error, '방명록을 남기지 못했어요.') : null;
}
export async function deleteGuest(id: number): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('village_guest_delete', { p_id: id });
  return !error && data === true;
}
export async function toggleLike(kind: SocialKind, id: number): Promise<{ liked: boolean; likes: number } | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('village_like_toggle', { p_kind: kind, p_id: id });
  if (error || !data || typeof data !== 'object') return { error: error ? say(error, '좋아요를 누르지 못했어요.') : '좋아요를 누르지 못했어요.' };
  const d = data as { liked?: unknown; likes?: unknown };
  return { liked: d.liked === true, likes: Number(d.likes) || 0 };
}
export async function listComments(kind: CommentKind, id: number): Promise<VillageComment[] | null> {
  const { data, error } = await (await createUserClient()).rpc('village_comment_list', { p_kind: kind, p_id: id });
  return error || !Array.isArray(data) ? null : (data as VillageComment[]);
}
export async function addComment(kind: CommentKind, id: number, body: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('village_comment_add', { p_kind: kind, p_id: id, p_body: body });
  return error ? say(error, '댓글을 달지 못했어요.') : null;
}
export async function deleteComment(id: number): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('village_comment_delete', { p_id: id });
  return !error && data === true;
}
export async function reportText(kind: 'guest' | 'comment', id: number, reason: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('village_text_report', { p_kind: kind, p_id: id, p_reason: reason });
  return error ? say(error, '신고하지 못했어요.') : null;
}
export async function setText(kind: 'guest' | 'comment', id: number, status: 'visible' | 'hidden'): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('admin_village_text_set', { p_kind: kind, p_id: id, p_status: status });
  return !error && data === true;
}
/** 사진 목록에 붙일 좋아요·댓글 수. 예전 DB(함수 없음)면 빈 표 */
export async function photoSocial(ids: number[]): Promise<Map<number, { likes: number; liked: boolean; comments: number }>> {
  const out = new Map<number, { likes: number; liked: boolean; comments: number }>();
  if (!ids.length) return out;
  const { data, error } = await (await createUserClient()).rpc('village_photo_social', { p_ids: ids });
  if (error || !Array.isArray(data)) return out;
  for (const r of data as { id: number; likes: number; liked: boolean; comments: number }[]) out.set(Number(r.id), { likes: Number(r.likes) || 0, liked: r.liked === true, comments: Number(r.comments) || 0 });
  return out;
}
