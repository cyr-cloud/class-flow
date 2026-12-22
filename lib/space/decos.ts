import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { decodeDeco, decoItem, encodeDeco, FRIEND_BUCKET, isFriendDeco } from './decoList';
import { createClient } from '@supabase/supabase-js';

// 내 얼굴 꾸미기(GAME-244). 값 · 잔액 · 권한은 DB 함수(my_deco · buy_deco · wear_deco, yuco-store 202612220010)가 정한다
/** counts: 같은 꾸미기를 몇 개 가졌는지(2026-12-22 「같은 스티커를 또사는것도 가능하게해」, DB 202612220150). DB가 예전이면 가진 것마다 1 */
export interface MyDeco { balance: number; owned: string[]; counts: Record<string, number>; wearing: string; shop: boolean; market: FriendDeco[] }

/** 친구 스티커 한 장(GAME-245). earned: 내가 만든 것일 때 받은 발자국 합. reports: 관리자에게만 */
export interface FriendDeco { id: string; name: string; price: number; sales: number; status: 'on' | 'down'; mine: boolean; maker: string; reported: boolean; earned?: number; reports?: number }

function cleanMarket(raw: unknown): FriendDeco[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((d): FriendDeco[] => {
    if (!d || typeof d !== 'object') return [];
    const o = d as Record<string, unknown>;
    if (typeof o.id !== 'string' || !isFriendDeco(o.id) || typeof o.name !== 'string') return [];
    return [{
      id: o.id, name: o.name.slice(0, 20), price: Number(o.price) || 0, sales: Number(o.sales) || 0,
      status: o.status === 'down' ? 'down' : 'on', mine: o.mine === true, maker: typeof o.maker === 'string' ? o.maker.slice(0, 40) : '',
      reported: o.reported === true,
      ...(typeof o.earned === 'number' ? { earned: o.earned } : {}), ...(typeof o.reports === 'number' ? { reports: o.reports } : {}),
    }];
  });
}

export async function readDeco(): Promise<MyDeco | null> {
  const client = await createUserClient({ readOnly: true });
  // 친구 스티커 목록(deco_market)은 DB가 예전이면 없다 — 그때는 빈 목록
  const [{ data, error }, market] = await Promise.all([client.rpc('my_deco'), client.rpc('deco_market').then((r) => (r.error ? [] : cleanMarket(r.data)), () => [])]);
  if (error || !data) return null;
  const owned: string[] = Array.isArray(data.owned) ? data.owned.filter((id: unknown): id is string => typeof id === 'string' && !!decoItem(id)) : [];
  const raw = data.counts && typeof data.counts === 'object' ? data.counts as Record<string, unknown> : {};
  return {
    balance: Number(data.balance) || 0,
    owned,
    counts: Object.fromEntries(owned.map((id) => [id, Math.max(1, Math.min(8, Math.floor(Number(raw[id]) || 1)))])),
    wearing: encodeDeco(decodeDeco(data.wearing)),
    shop: data.shop === true,
    market,
  };
}

/** 마을 입장권에 실을 꾸미기. 표가 없거나 읽지 못하면 '' (꾸미기 없이 들어간다) */
export async function wearingDeco(): Promise<string> {
  try { return (await readDeco())?.wearing ?? ''; } catch { return ''; }
}

export async function buyDeco(id: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('buy_deco', { p_id: id });
  return error ? (error.code === 'P0001' || error.code === '42501' ? error.message : '꾸미기를 사지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

export async function wearDeco(deco: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('wear_deco', { p_deco: deco });
  return error ? (error.code === 'P0001' ? error.message : '꾸미기를 저장하지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

// ── 친구 스티커 올리기 · 신고 · 내리기 (GAME-245). 규칙은 DB(yuco-store 202612230010_user_stickers.sql)가 정한다
const dbMessage = (error: { code?: string; message: string }, fallback: string) => (error.code === 'P0001' || error.code === '42501' || error.code === '22023' ? error.message : fallback);

/** 친구 스티커 그림 파일 지우기. 보관함 API는 지울 때 읽기 권한도 보는데 학생 · 관리자에게 읽기 정책이 없어 조용히 실패했다
 * (2026-12-22 운영 시험에서 내린 뒤에도 파일이 남은 것을 보고 고침). DB가 내리기 · 취소를 허락한 뒤에만 부르고, 서버 키로 지운다 */
async function removeFriendFile(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  await admin.storage.from(FRIEND_BUCKET).remove([`${id}.webp`]).catch(() => null);
}

/** 그림(256칸 이하 webp · png, 이름은 늘 u<번호>.webp)을 올려 판매를 시작한다. 성공하면 새 꾸미기 id(u<번호>) */
export async function uploadFriendDeco(name: string, price: number, image: Uint8Array, type: 'image/webp' | 'image/png'): Promise<{ id: string } | { message: string }> {
  const client = await createUserClient();
  const made = await client.rpc('create_user_deco', { p_name: name, p_price: price, p_agree: true });
  if (made.error || typeof made.data !== 'number') return { message: made.error ? dbMessage(made.error, '스티커를 올리지 못했어요. 잠시 뒤 다시 해 주세요.') : '스티커를 올리지 못했어요.' };
  const num = made.data, id = `u${num}`;
  const up = await client.storage.from(FRIEND_BUCKET).upload(`${id}.webp`, image, { contentType: type, upsert: false, cacheControl: '31536000' });
  if (up.error) { await client.rpc('cancel_user_deco', { p_id: num }); return { message: '그림을 올리지 못했어요. 잠시 뒤 다시 해 주세요.' }; }
  const pub = await client.rpc('publish_user_deco', { p_id: num });
  if (pub.error) {
    await removeFriendFile(id);
    await client.rpc('cancel_user_deco', { p_id: num });
    return { message: dbMessage(pub.error, '스티커를 올리지 못했어요. 잠시 뒤 다시 해 주세요.') };
  }
  return { id };
}

export async function reportFriendDeco(id: string, reason: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('report_user_deco', { p_id: id, p_reason: reason });
  return error ? dbMessage(error, '신고하지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** 내리기: 관리자는 아무 스티커나, 만든 사람은 자기 것. 관리자가 내리면 그림 파일도 지운다 */
export async function downFriendDeco(id: string): Promise<string | null> {
  const client = await createUserClient();
  const { error } = await client.rpc('down_user_deco', { p_id: id });
  if (error) return dbMessage(error, '내리지 못했어요. 잠시 뒤 다시 해 주세요.');
  await removeFriendFile(id);
  return null;
}
