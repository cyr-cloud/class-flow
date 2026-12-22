import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { CHANNEL_BUCKET, type ChannelState, type ChannelView } from './channel';

// 「내 채널」(GAME-236 · 238). 권한 · 계산은 DB 함수가 한다. 채널 사진은 1시간짜리 서명 주소로 바꿔 보낸다
const TTL = 60 * 60;
const said = (code: string | undefined, message: string, fallback: string) => (code === 'P0001' || code === '22023' ? message : fallback);

async function sign(paths: string[]): Promise<Map<string, string>> {
  const uniq = [...new Set(paths.filter(Boolean))];
  if (!uniq.length) return new Map();
  const { data } = await (await createUserClient()).storage.from(CHANNEL_BUCKET).createSignedUrls(uniq, TTL);
  return new Map((data ?? []).flatMap((s) => (s.path && s.signedUrl ? [[s.path, s.signedUrl] as const] : [])));
}
const view = (v: Record<string, unknown>, url: Map<string, string>): ChannelView => ({
  key: String(v.key ?? ''), name: typeof v.name === 'string' ? v.name : null, photo: typeof v.photo === 'string' ? url.get(v.photo) ?? null : null,
  nickname: String(v.nickname ?? '이름 없음'), subs: Number(v.subs) || 0, followers: Number(v.followers) || 0,
  subscribed: !!v.subscribed, mine: !!v.mine, ...(v.rank != null ? { rank: Number(v.rank) } : {}),
});

export async function readChannel(): Promise<{ channel?: ChannelState; error?: string; closed?: boolean }> {
  const { data, error } = await (await createUserClient()).rpc('my_channel');
  if (error) { const closed = /준비 중/.test(error.message); return { error: closed ? '아직 열리지 않은 존이에요.' : '채널을 불러오지 못했어요.', closed }; }
  const d = data as Record<string, unknown>, me = d.me as Record<string, unknown>, top = (Array.isArray(d.top) ? d.top : []).filter((t): t is Record<string, unknown> => !!t && typeof t === 'object'); // 지워진 계정 등은 DB가 null로 준다(2026-12-22 「채널을 불러오지 못했어요」)
  const url = await sign([String(me.realPhoto ?? ''), String(me.photo ?? ''), ...top.map((t) => String(t.photo ?? ''))]);
  return { channel: {
    me: { ...view(me, url), hiddenByReports: !!me.hiddenByReports, realName: typeof me.realName === 'string' ? me.realName : null, realPhoto: typeof me.realPhoto === 'string' ? url.get(me.realPhoto) ?? null : null },
    subs: Number(d.subs) || 0, parts: d.parts as ChannelState['parts'], month: String(d.month ?? ''), monthSubs: Number(d.monthSubs) || 0,
    rank: d.rank == null ? null : Number(d.rank), total: Number(d.total) || 0,
    fans: (Array.isArray(d.fans) ? d.fans : []).map((f: { nickname?: string; at?: string }) => ({ nickname: String(f.nickname ?? ''), at: String(f.at ?? '') })),
    top: top.map((t) => view(t, url)),
  } };
}

/** 이름 · 사진 바꾸기. photo: 새 경로 · ''(빼기) · null(그대로). 안 쓰게 된 사진은 지운다 */
export async function setChannel(name: string, photo: string | null, agree: boolean): Promise<string | null> {
  const db = await createUserClient();
  const { data, error } = await db.rpc('channel_set', { p_name: name, p_photo: photo, p_agree: agree });
  if (error) return said(error.code, error.message, '채널을 바꾸지 못했어요.');
  if (typeof data === 'string' && data) await db.storage.from(CHANNEL_BUCKET).remove([data]).catch(() => {});
  return null;
}
export async function removeChannelFile(path: string) {
  await (await createUserClient()).storage.from(CHANNEL_BUCKET).remove([path]).catch(() => {});
}
export async function subscribeChannel(key: string): Promise<{ result?: string; error?: string }> {
  const { data, error } = await (await createUserClient()).rpc('channel_subscribe', { p_key: key });
  return error ? { error: said(error.code, error.message, '구독하지 못했어요.') } : { result: String(data) };
}
export async function reportChannel(key: string, reason: string): Promise<{ result?: string; error?: string }> {
  const { data, error } = await (await createUserClient()).rpc('channel_report', { p_key: key, p_reason: reason });
  return error ? { error: said(error.code, error.message, '신고하지 못했어요.') } : { result: String(data) };
}
export async function setChannelHidden(key: string, hidden: boolean): Promise<boolean> {
  const { data, error } = await (await createUserClient()).rpc('admin_channel_set', { p_key: key, p_hidden: hidden });
  return !error && !!data;
}
/** 마을 프로필 카드: 닉네임으로 채널 찾기. 스튜디오가 안 열린 사람에게는 빈 목록 */
export async function lookupChannels(nickname: string): Promise<ChannelView[]> {
  const { data, error } = await (await createUserClient()).rpc('channel_lookup', { p_nickname: nickname });
  if (error || !Array.isArray(data)) return [];
  const rows = (data as unknown[]).filter((r): r is Record<string, unknown> => !!r && typeof r === 'object');
  const url = await sign(rows.map((r) => String(r.photo ?? '')));
  return rows.map((r) => view(r, url));
}
