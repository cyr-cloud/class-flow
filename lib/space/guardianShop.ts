import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { isSpirit, type Spirit } from './spiritBlessing';
import { isGuardian, type GuardianId } from './guardians';

// 오방신수(GAME-188): 내 신수 · 모시기 · 데리고 다니기. 값·잔액·조건·각성은 DB 함수(my_guardians · buy_guardian · follow_pet, 202612150001)가 정한다
export interface MyGuardian { id: GuardianId; following: boolean; mins: number; awake: number }
export interface GuardianShop { balance: number; element: Spirit | null; shop: boolean; admin: boolean; own: number; other: number; owned: MyGuardian[] }

export async function readGuardians(): Promise<GuardianShop | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_guardians');
  if (error || !data) return null;
  const owned = (Array.isArray(data.owned) ? data.owned : []).flatMap((g: { id?: unknown; following?: unknown; mins?: unknown; awake?: unknown }): MyGuardian[] =>
    isGuardian(g.id) ? [{ id: g.id, following: g.following === true, mins: Number(g.mins) || 0, awake: Math.min(3, Math.max(1, Number(g.awake) || 1)) }] : []);
  return { balance: Number(data.balance) || 0, element: isSpirit(data.element) ? data.element : null, shop: data.shop === true, admin: data.admin === true, own: Number(data.own) || 3000, other: Number(data.other) || 5000, owned };
}

export async function buyGuardian(id: GuardianId): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('buy_guardian', { p_id: id });
  return error ? (error.code === 'P0001' || error.code === '42501' ? error.message : '신수를 모시지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** 데리고 다닐 신수(null이면 쉬게 둔다). 드래곤과 같은 follow_pet */
export async function followGuardian(id: GuardianId | null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('follow_pet', { p_pet: id });
  return error ? (error.code === 'P0001' ? error.message : '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
