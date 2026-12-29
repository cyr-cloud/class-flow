import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { MAX_STAGE, isPet, type PetId } from './pets';

// 용 둥지(GAME-82): 내 드래곤 · 알 사기 · 데리고 다니기. 값·뽑기·잔액은 DB 함수가 정한다.

export interface NestPet { pet: PetId; following: boolean; /** 0 아기 · 1 꼬마 · 2 청소년 · 3 성인(GAME-83) · 4 비행(GAME-141) */ stage: number; /** 마을에서 보이는 모습 단계(GAME-180). 고르지 않았으면 stage와 같다 */ look: number }
export interface Nest { balance: number; price: number; /** 영양제 값(0031 전이면 없다) */ feed?: number; pets: NestPet[] }

export async function readNest(): Promise<Nest | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_pets');
    if (error || !data) return null;
    const pets = (data.pets as { pet: string; following: boolean; stage?: number; look?: number }[]).flatMap((p): NestPet[] => {
      if (!isPet(p.pet)) return [];
      const stage = Math.min(MAX_STAGE, Math.max(0, Number(p.stage ?? 0)));
      return [{ pet: p.pet, following: p.following, stage, look: Math.min(stage, Math.max(0, Number(p.look ?? stage))) }];
    });
    return { balance: Number(data.balance), price: Number(data.price), feed: data.feed == null ? undefined : Number(data.feed), pets };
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
export async function followPet(pet: string | null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('follow_pet', { p_pet: pet });
  return error ? (error.code === 'P0001' ? error.message : '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** 마을에서 보일 모습 단계를 고른다(GAME-180). 지금 단계까지만. 막히면 오류 글 */
export async function lookPet(pet: PetId, look: number): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('pet_look', { p_pet: pet, p_look: look });
  return error ? (error.code === 'P0001' ? error.message : '모습을 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** 영양제를 먹여 한 단계 키운다(GAME-83). 새 단계 또는 오류 글 */
export async function feedPet(pet: PetId): Promise<{ stage: number } | { error: string }> {
  const { data, error } = await (await createUserClient()).rpc('feed_pet', { p_pet: pet });
  if (error || !Number.isInteger(data?.stage)) return { error: error?.code === 'P0001' ? error.message : '영양제를 먹이지 못했어요. 잠시 뒤 다시 해 주세요.' };
  return { stage: data.stage };
}
