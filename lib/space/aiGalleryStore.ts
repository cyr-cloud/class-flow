import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { AI_GALLERY_BUCKET, type AiEntry, type AiGalleryState, type AiRank } from './aiGallery';

// AI 갤러리(GAME-233). 권한 · 단계(출품 · 투표) · 정산은 DB 함수가 확인한다. 그림 주소는 1시간짜리 서명 주소
const TTL = 60 * 60;
interface EntryRow { id: number; path: string; caption: string; mine: boolean; status: 'visible' | 'hidden'; voted: boolean; reported: boolean; votes: number | null; reports: number | null }
interface RankRow { rank: number; votes: number; nickname: string | null; path: string | null; caption: string | null; mine: boolean }

export async function readAiGallery(): Promise<AiGalleryState | null> {
  const db = await createUserClient();
  const { data, error } = await db.rpc('ai_gallery_state');
  if (error || !data || typeof data !== 'object') return null;
  const entries = (Array.isArray(data.entries) ? data.entries : []) as EntryRow[];
  const ranks = (Array.isArray(data.last?.ranks) ? data.last.ranks : []) as RankRow[];
  const paths = [...entries.map((e) => e.path), ...ranks.flatMap((r) => (r.path ? [r.path] : []))];
  const { data: signed } = paths.length ? await db.storage.from(AI_GALLERY_BUCKET).createSignedUrls(paths, TTL) : { data: [] };
  const url = new Map((signed ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  return {
    week: String(data.week), phase: data.phase === 'vote' ? 'vote' : 'entry', admin: !!data.admin,
    theme: data.theme && typeof data.theme === 'object' ? { title: String(data.theme.title), prompt: String(data.theme.prompt), tip: String(data.theme.tip ?? ''), face: !!data.theme.face } : null,
    votesLeft: Math.max(0, Number(data.votesLeft) || 0),
    entries: entries.flatMap((e): AiEntry[] => { const u = url.get(e.path); return u ? [{ id: e.id, url: u, caption: e.caption, mine: e.mine, status: e.status, voted: e.voted, reported: e.reported, votes: e.votes, reports: e.reports }] : []; }),
    last: data.last ? { week: String(data.last.week), title: data.last.title ?? null,
      ranks: ranks.map((r): AiRank => ({ rank: r.rank, votes: r.votes, nickname: r.nickname, url: (r.path && url.get(r.path)) || null, caption: r.caption ?? '', mine: r.mine })) } : null,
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
