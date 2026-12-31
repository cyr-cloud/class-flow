import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { galleryImageUrl, isPostId } from '@/lib/gallery/model';
import { PROMPT_COURSE } from '@/lib/azit/model';
import { BANNED_MESSAGE, commentsForViewer, CONSENT_MESSAGE } from '@/lib/gallery/store';
import { addComment, deleteComment, listComments, reportText } from './guestbookStore';
import { AI_GALLERY_BUCKET, type AiComment, type AiEntry, type AiGalleryState, type AiRank } from './aiGallery';

// AI 갤러리(GAME-233). 권한 · 단계(출품 · 투표) · 정산은 DB 함수가 확인한다. 그림 주소는 1시간짜리 서명 주소
const TTL = 60 * 60;
// path = 스튜디오 보관함(비공개), image = 아지트 결과물 그림(공개). 둘 중 하나만 온다(GAL-11)
interface EntryRow { image?: string | null; post?: string | null; lesson?: number | null; author?: string | null; comments?: number | null; id: number; path: string | null; caption: string; mine: boolean; status: 'visible' | 'hidden'; voted: boolean; reported: boolean; votes: number | null; reports: number | null }
interface RankRow { image?: string | null; rank: number; votes: number; nickname: string | null; path: string | null; caption: string | null; mine: boolean }

export async function readAiGallery(): Promise<AiGalleryState | null> {
  const db = await createUserClient();
  const { data, error } = await db.rpc('ai_gallery_state');
  if (error || !data || typeof data !== 'object') return null;
  const entries = (Array.isArray(data.entries) ? data.entries : []) as EntryRow[];
  const ranks = (Array.isArray(data.last?.ranks) ? data.last.ranks : []) as RankRow[];
  const paths = [...entries.flatMap((e) => (e.path ? [e.path] : [])), ...ranks.flatMap((r) => (r.path ? [r.path] : []))];
  const { data: signed } = paths.length ? await db.storage.from(AI_GALLERY_BUCKET).createSignedUrls(paths, TTL) : { data: [] };
  const url = new Map((signed ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const src = (r: { path: string | null; image?: string | null }) => (r.path && url.get(r.path)) || (r.image && base ? galleryImageUrl(base, r.image) : null);
  return {
    week: String(data.week), phase: data.phase === 'vote' ? 'vote' : 'entry', admin: !!data.admin,
    theme: data.theme && typeof data.theme === 'object' ? { title: String(data.theme.title), prompt: String(data.theme.prompt), tip: String(data.theme.tip ?? ''), face: !!data.theme.face, code: typeof data.theme.code === 'string' && /^p\d{7,8}$/.test(data.theme.code) ? data.theme.code : null } : null,
    votesLeft: Math.max(0, Number(data.votesLeft) || 0),
    entries: entries.flatMap((e): AiEntry[] => { const u = src(e); return u ? [{ id: e.id, url: u, caption: e.caption, mine: e.mine, status: e.status, voted: e.voted, reported: e.reported, votes: e.votes, reports: e.reports, comments: Number(e.comments) || 0,
      post: e.post && isPostId(e.post) && e.lesson ? { path: `/courses/${PROMPT_COURSE}/${Number(e.lesson)}/posts/${e.post}`, author: e.author ?? '익명', comments: Number(e.comments) || 0 } : null }] : []; }),
    last: data.last ? { week: String(data.last.week), title: data.last.title ?? null,
      ranks: ranks.map((r): AiRank => ({ rank: r.rank, votes: r.votes, nickname: r.nickname, url: src(r), caption: r.caption ?? '', mine: r.mine })) } : null,
  };
}

const said = (code: string | undefined, message: string, fallback: string) => (code === 'P0001' || code === '22023' ? message : fallback);

export async function addAiEntry(path: string, caption: string, agree: boolean): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('ai_gallery_add', { p_path: path, p_caption: caption, p_agree: agree });
  return error ? said(error.code, error.message, '출품하지 못했어요.') : null;
}
export async function removeAiFile(path: string) {
  await (await createUserClient()).storage.from(AI_GALLERY_BUCKET).remove([path]).catch(() => {});
}
export async function voteAiEntry(id: number): Promise<{ result?: string; error?: string }> {
  const { data, error } = await (await createUserClient()).rpc('ai_gallery_vote', { p_id: id });
  return error ? { error: said(error.code, error.message, '투표하지 못했어요.') } : { result: String(data) };
}
export async function reportAiEntry(id: number, reason: string): Promise<{ result?: string; error?: string }> {
  const { data, error } = await (await createUserClient()).rpc('ai_gallery_report', { p_id: id, p_reason: reason });
  return error ? { error: said(error.code, error.message, '신고하지 못했어요.') } : { result: String(data) };
}
/** 지우기(올린 사람 · 관리자). 목록에서 빼고 파일도 지운다 */
export async function deleteAiEntry(id: number): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('ai_gallery_delete', { p_id: id });
  if (error) return false;
  if (typeof data === 'string' && data) await removeAiFile(data);
  return true;
}
export async function setAiEntry(id: number, status: 'visible' | 'hidden'): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('admin_ai_gallery_set', { p_id: id, p_status: status });
  return !error && !!data;
}

// ── 작품 댓글 (GAL-14). 스튜디오에서 바로 낸 작품은 마을 댓글, 아지트에서 온 작품은 그 결과물의 댓글을 쓴다. 볼 수 있는지는 DB가 확인한다
type Said = { error?: string };
async function linkedPost(id: number): Promise<{ post: string | null } | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('ai_gallery_post', { p_id: id });
  return error ? { error: said(error.code, error.message, '댓글을 불러오지 못했어요.') } : { post: typeof data === 'string' && isPostId(data) ? data : null };
}
export async function aiComments(id: number): Promise<{ comments?: AiComment[]; error?: string }> {
  const at = await linkedPost(id);
  if ('error' in at) return at;
  if (at.post) {
    const rows = await commentsForViewer(await createUserClient({ readOnly: true }), PROMPT_COURSE, null, at.post);
    return { comments: rows.map((c) => ({ id: c.id, body: c.body, author: c.author, mine: c.is_mine, hidden: false, reported: false, at: c.created_at })) };
  }
  const rows = await listComments('aigallery', id);
  return rows ? { comments: rows.map((c) => ({ id: String(c.id), body: c.body, author: c.nickname ?? '탈퇴한 회원', mine: c.mine, hidden: c.status === 'hidden', reported: c.reported, at: c.createdAt })) } : { error: '댓글을 불러오지 못했어요.' };
}
export async function addAiComment(id: number, userId: string, body: string): Promise<Said> {
  const at = await linkedPost(id);
  if ('error' in at) return at;
  if (!at.post) { const e = await addComment('aigallery', id, body); return e ? { error: e } : {}; }
  const { error } = await (await createUserClient()).from('comments').insert({ post_id: at.post, user_id: userId, body: body.trim() });
  if (!error) return {};
  return { error: error.code === 'P0004' ? BANNED_MESSAGE : error.code === 'P0005' ? CONSENT_MESSAGE : error.code === 'P0001' ? '댓글은 하루 50개까지 쓸 수 있어요. 내일 다시 써 주세요.' : error.code === '42501' ? '닉네임을 정한 뒤에 댓글을 쓸 수 있어요.' : '댓글을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' };
}
export async function removeAiComment(id: number, comment: string): Promise<Said> {
  const at = await linkedPost(id);
  if ('error' in at) return at;
  if (!at.post) return Number.isSafeInteger(Number(comment)) && (await deleteComment(Number(comment))) ? {} : { error: '댓글을 지우지 못했어요.' };
  if (!isPostId(comment)) return { error: '댓글을 지우지 못했어요.' };
  const { data, error } = await (await createUserClient()).from('comments').delete().eq('id', comment).eq('post_id', at.post).select('id');
  return error || !data?.length ? { error: '댓글을 지우지 못했어요.' } : {};
}
export async function reportAiComment(id: number, comment: string, reason: string): Promise<Said> {
  const at = await linkedPost(id);
  if ('error' in at) return at;
  if (!at.post) { const e = Number.isSafeInteger(Number(comment)) ? await reportText('comment', Number(comment), reason) : '신고하지 못했어요.'; return e ? { error: e } : {}; }
  if (!isPostId(comment)) return { error: '신고하지 못했어요.' };
  const { data, error } = await (await createUserClient()).rpc('report_content', { p_target: 'comment', p_id: comment, p_reason: reason, p_detail: '' });
  return error || data !== true ? { error: '신고하지 못했어요.' } : {};
}
