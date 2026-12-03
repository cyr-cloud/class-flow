import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { isPet, type PetId } from './pets';

// 용 둥지(GAME-82): 내 드래곤 · 알 사기 · 데리고 다니기. 값·뽑기·잔액은 DB 함수가 정한다.

export interface Nest { balance: number; price: number; pets: { pet: PetId; following: boolean }[] }

export async function readNest(): Promise<Nest | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_pets');
    if (error || !data) return null;
    const pets = (data.pets as { pet: string; following: boolean }[]).filter((p): p is { pet: PetId; following: boolean } => isPet(p.pet));
    return { balance: Number(data.balance), price: Number(data.price), pets };
  } catch {
    return null;
  }
}

/** 알을 사서 바로 깨운다. 나온 드래곤 또는 오류 글 */
export async function buyEgg(): Promise<{ pet: PetId } | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('buy_dragon_egg');
  if (error || !isPet(data?.pet)) return { error: error?.code === 'P0001' ? error.message : '알을 사지 못했어요. 잠시 뒤 다시 해 주세요.' };
  return { pet: data.pet };
}

/** 데리고 다닐 드래곤(null이면 둥지에 둔다). 막히면 오류 글 */
export async function followPet(pet: PetId | null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('follow_pet', { p_pet: pet });
  return error ? (error.code === 'P0001' ? error.message : '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
