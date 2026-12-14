import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { isWing, type WingId } from './wingList';

// 내 날개(2026-12-14 학생 공개). 값·잔액·권한은 DB 함수(my_wings · buy_wing · wear_wing, 202612140201)가 정한다
export interface MyWings { balance: number; owned: WingId[]; wearing: WingId | null; price: number; shop: boolean }

export async function readWings(): Promise<MyWings | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_wings');
  if (error || !data) return null;
  return {
    balance: Number(data.balance) || 0,
    owned: Array.isArray(data.owned) ? data.owned.filter(isWing) : [],
    wearing: isWing(data.wearing) ? data.wearing : null,
    price: Number(data.price) || 500,
    shop: data.shop === true,
  };
}

/** 마을 입장권에 실을 단 날개. 표가 없거나 읽지 못하면 '' (날개 없이 들어간다) */
export async function wearingWing(): Promise<WingId | ''> {
  try { return (await readWings())?.wearing ?? ''; } catch { return ''; }
}

export async function buyWing(wing: WingId): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('buy_wing', { p_wing: wing });
  return error ? (error.code === 'P0001' || error.code === '42501' ? error.message : '날개를 사지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

export async function wearWing(wing: WingId | null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('wear_wing', { p_wing: wing });
  return error ? (error.code === 'P0001' ? error.message : '날개를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
