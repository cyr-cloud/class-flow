import 'server-only';
import { characterFiles } from '@/lib/characters/files';
import { createUserClient } from '@/lib/supabase/server';
import { STALL_FREE_CHARS } from './stallModel';
import type { StallBoard, StallBrand, StallItem, StallKind, StallRank } from './stallModel';

// 학생이 여는 천막(GAME-309). 신청, 승인, 예약, 전달은 DB 함수가 정하고 여기서는 그림 주소와 캐릭터 이름만 붙인다
type Client = Awaited<ReturnType<typeof createUserClient>>;
export const STALL_BUCKET = 'stall-art';
const TTL = 3600;
export const stallMessage = (e: { code?: string; message: string }, fallback: string) => (e.code === 'P0001' || e.code === '42501' ? e.message : fallback);

async function dress(client: Client, lists: StallItem[][], brands: { maker: string; logo: boolean }[] = [], logoToo = false): Promise<Map<string, string>> {
  const items = lists.flat(), paths = [...new Set([...items.flatMap((i) => i.pieces.map((p) => `item/${i.id}-${p.n}.webp`)), ...items.filter((i) => i.maker && (i.logo || logoToo)).map((i) => `brand/${i.maker}.webp`), ...brands.filter((b) => b.logo).map((b) => `brand/${b.maker}.webp`)])];
  const [{ data }, files] = await Promise.all([paths.length ? client.storage.from(STALL_BUCKET).createSignedUrls(paths, TTL) : { data: [] }, characterFiles()]);
  const url = new Map((data ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path!, d.signedUrl!] as [string, string]));
  for (const i of items) {
    i.logoImage = i.maker ? url.get(`brand/${i.maker}.webp`) ?? null : null;
    // 아직 못 만난 캐릭터는 이름을 알리지 않는다(발자국 상점과 같은 기준)
    for (const p of i.pieces) {
      p.image = url.get(`item/${i.id}-${p.n}.webp`) ?? null;
      p.characterName = p.character ? (p.can || i.mine || logoToo || p.character <= STALL_FREE_CHARS ? files?.roster.find((r) => r.id === p.character)?.name ?? null : '아직 못 만난 캐릭터') : null;
    }
  }
  return url;
}

export async function readStalls(): Promise<StallBoard | null> {
  const client = await createUserClient({ readOnly: true });
  const [{ data, error }, own, files] = await Promise.all([client.rpc('stall_board'), client.from('user_characters').select('user_id, character_id'), characterFiles()]);
  if (error || !data) return null;
  const board = data as StallBoard;
  const mine = new Set((own.data ?? []).map((r) => Number(r.character_id)).filter((id) => id <= 96));
  const pick = [...new Set([...mine, ...Array.from({ length: STALL_FREE_CHARS }, (_, i) => i + 1)])].sort((a, b) => Number(mine.has(b)) - Number(mine.has(a)) || a - b);
  board.characters = pick.map((id) => ({ id, mine: mine.has(id), name: files?.roster.find((r) => r.id === id)?.name ?? `${id}번` }));
  // 지난번에 저장한 내 로고도 신청서에 다시 보인다
  const me = own.data?.[0]?.user_id as string | undefined;
  const url = await dress(client, [board.stalls, board.applied, board.orders], board.brand?.logo && me ? [{ maker: me, logo: true }] : []);
  if (board.brand) board.brand.logoImage = url.get(`brand/${me}.webp`) ?? null;
  return board;
}

export async function readBrand(user: string): Promise<StallBrand | null> {
  const client = await createUserClient({ readOnly: true });
  const { data, error } = await client.rpc('stall_brand', { p_user: user });
  if (error || !data) return null;
  const brand = data as StallBrand, url = await dress(client, [brand.items], [brand]);
  brand.logoImage = url.get(`brand/${brand.maker}.webp`) ?? null;
  return brand;
}

/** 판매 랭킹(GAME-356). 물건은 천막에 건 그림을, 브랜드는 로고를 붙인다 */
export async function readRank(): Promise<StallRank | null> {
  const client = await createUserClient({ readOnly: true }), { data, error } = await client.rpc('stall_rank');
  if (error || !data) return null;
  const rank = data as StallRank, path = (r: StallRank['rows'][number]) => (r.what === 'brand' ? r.maker && `brand/${r.maker}.webp` : `item/${r.item}-${r.n}.webp`);
  const paths = [...new Set(rank.rows.map(path).filter((p): p is string => !!p))];
  const { data: signed } = paths.length ? await client.storage.from(STALL_BUCKET).createSignedUrls(paths, TTL) : { data: [] };
  const url = new Map((signed ?? []).filter((d) => d.path && d.signedUrl).map((d) => [d.path!, d.signedUrl!] as [string, string]));
  for (const r of rank.rows) r.image = url.get(path(r) || '') ?? null;
  return rank;
}

export type AdminStall = StallItem & { created: string; brandOk: boolean; brandLogo: boolean; who: string | null };
export async function readStallAdmin(client: Client): Promise<AdminStall[] | null> {
  const { data, error } = await client.rpc('stall_admin');
  if (error || !Array.isArray(data)) return null;
  const list = data as AdminStall[];
  await dress(client, [list], [], true);
  return list;
}

export interface Art { bytes: Uint8Array; type: 'image/webp' | 'image/png' }
/** 신청: 줄을 만들고 그림을 올린 뒤 낸다. 도중에 실패하면 거둔다. 문제가 있으면 안내 글 */
export async function applyStall(v: { brand: string; brandAbout: string; pieces: { kind: StallKind; character: number | null; title: string; art: Art }[]; title: string; about: string; logo: Art | null }, user: string): Promise<string | null> {
  const client = await createUserClient(), box = client.storage.from(STALL_BUCKET);
  const made = await client.rpc('stall_apply', { p_brand: v.brand, p_brand_about: v.brandAbout, p_logo: !!v.logo, p_kind: 'mix', p_pieces: v.pieces.map((p) => ({ kind: p.kind, title: p.title, character: p.character })), p_title: v.title, p_about: v.about, p_agree: true });
  if (made.error) return stallMessage(made.error, '신청하지 못했어요. 잠시 뒤 다시 해 주세요.');
  const { id, logo } = made.data as { id: number; logo: boolean };
  const names = v.pieces.map((_, i) => `item/${id}-${i + 1}.webp`);
  const drop = async (text: string) => { await box.remove(names); await client.rpc('stall_withdraw', { p_id: id }); return text; };
  if (v.logo && logo) {
    await box.remove([`brand/${user}.webp`]);   // 다시 낼 때 예전 로고
    const up = await box.upload(`brand/${user}.webp`, v.logo.bytes, { contentType: v.logo.type, upsert: false });
    if (up.error) return drop('로고를 올리지 못했어요. 잠시 뒤 다시 해 주세요.');
  }
  const ups = await Promise.all(v.pieces.map((p, i) => box.upload(names[i], p.art.bytes, { contentType: p.art.type, upsert: false })));
  if (ups.some((u) => u.error)) return drop('그림을 올리지 못했어요. 잠시 뒤 다시 해 주세요.');
  const sent = await client.rpc('stall_send', { p_id: id });
  return sent.error ? drop(stallMessage(sent.error, '신청하지 못했어요. 잠시 뒤 다시 해 주세요.')) : null;
}

export async function buyStall(piece: number, expected: number): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('stall_buy', { p_piece: piece, p_expected: expected });
  return error ? stallMessage(error, '예약하지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
export async function withdrawStall(id: number): Promise<string | null> {
  const client = await createUserClient(), { data: it } = await client.rpc('stall_board');
  // 줄이 사라지면 지울 권한도 없어져서 그림을 먼저 지운다(확인 중인 내 신청일 때만)
  if ((it as StallBoard | null)?.applied.some((a) => a.id === id && a.status === 'wait')) await client.storage.from(STALL_BUCKET).remove([1, 2, 3].map((n) => `item/${id}-${n}.webp`));
  const { error } = await client.rpc('stall_withdraw', { p_id: id });
  return error ? stallMessage(error, '거두지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
