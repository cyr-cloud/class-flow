import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { PHOTO_BUCKET, isPhotoPlace, type VillagePhoto } from './photos';
import { photoSocial } from './guestbookStore';

// 마을 사진 갤러리 (GAME-93). 권한은 DB 함수와 보관함 규칙이 확인한다. 그림 주소는 1시간짜리 서명 주소
const TTL = 60 * 60;
interface Row { id: number; path: string; caption: string; place: string; nickname: string | null; mine: boolean; status: 'visible' | 'hidden'; report_count: number; reported: boolean; created_at: string }

export async function listPhotos(): Promise<VillagePhoto[] | null> {
  const db = await createUserClient();
  const { data, error } = await db.rpc('village_photo_list');
  if (error || !Array.isArray(data)) return null;
  const rows = data as Row[];
  if (!rows.length) return [];
  const [{ data: signed }, social] = await Promise.all([db.storage.from(PHOTO_BUCKET).createSignedUrls(rows.map((r) => r.path), TTL), photoSocial(rows.map((r) => r.id))]);
  const url = new Map((signed ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
  return rows.flatMap((r) => {
    const u = url.get(r.path);
    return u ? [{ id: r.id, url: u, caption: r.caption, place: isPhotoPlace(r.place) ? r.place : 'village', nickname: r.nickname, mine: r.mine, status: r.status, reportCount: r.report_count, reported: r.reported, createdAt: r.created_at, ...(social.get(r.id) ?? { likes: 0, liked: false, comments: 0 }) }] : [];
  });
}

/** 올린 파일을 목록에 넣는다. 실패하면 오류 글(파일은 부른 쪽이 지운다) */
export async function addPhoto(path: string, caption: string, place: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('village_photo_add', { p_path: path, p_caption: caption, p_place: place });
  return error ? (error.code === 'P0001' ? error.message : '사진을 올리지 못했어요.') : null;
}

export async function removeFile(path: string) {
  await (await createUserClient()).storage.from(PHOTO_BUCKET).remove([path]).catch(() => {});
}

export async function reportPhoto(id: number, reason: string): Promise<{ result?: string; error?: string }> {
  const { data, error } = await (await createUserClient()).rpc('village_photo_report', { p_id: id, p_reason: reason });
  return error ? { error: error.code === 'P0001' ? error.message : '신고하지 못했어요.' } : { result: String(data) };
}

/** 지우기(올린 사람·관리자). 목록에서 빼고 파일도 지운다 */
export async function deletePhoto(id: number): Promise<boolean> {
  const db = await createUserClient();
  const { data, error } = await db.rpc('village_photo_delete', { p_id: id });
  if (error || typeof data !== 'string') return false;
  await db.storage.from(PHOTO_BUCKET).remove([data]).catch(() => {});
  return true;
}

export async function setPhoto(id: number, status: 'visible' | 'hidden'): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('admin_village_photo_set', { p_id: id, p_status: status });
  return !error && data === true;
}
