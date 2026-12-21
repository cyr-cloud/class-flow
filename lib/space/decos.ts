import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { decodeDeco, decoItem, encodeDeco } from './decoList';

// 내 얼굴 꾸미기(GAME-244). 값 · 잔액 · 권한은 DB 함수(my_deco · buy_deco · wear_deco, yuco-store 202612220010)가 정한다
/** counts: 같은 꾸미기를 몇 개 가졌는지(2026-12-22 「같은 스티커를 또사는것도 가능하게해」, DB 202612220150). DB가 예전이면 가진 것마다 1 */
export interface MyDeco { balance: number; owned: string[]; counts: Record<string, number>; wearing: string; shop: boolean }

export async function readDeco(): Promise<MyDeco | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_deco');
  if (error || !data) return null;
  const owned: string[] = Array.isArray(data.owned) ? data.owned.filter((id: unknown): id is string => typeof id === 'string' && !!decoItem(id)) : [];
  const raw = data.counts && typeof data.counts === 'object' ? data.counts as Record<string, unknown> : {};
  return {
    balance: Number(data.balance) || 0,
    owned,
    counts: Object.fromEntries(owned.map((id) => [id, Math.max(1, Math.min(8, Math.floor(Number(raw[id]) || 1)))])),
    wearing: encodeDeco(decodeDeco(data.wearing)),
    shop: data.shop === true,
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
