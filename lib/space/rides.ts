import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { isVehicle, type VehicleId } from './vehicles';

// 내 탈것(GAME-307). 값 · 잔액 · 권한은 DB 함수(my_rides · use_ride · night_goods_buy, 202612290160)가 정한다
export interface MyRides { balance: number; riding: VehicleId | null; owned: VehicleId[]; goods: { id: VehicleId; price: number }[] }

export async function readRides(): Promise<MyRides | null> {
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_rides');
  if (error || !data) return null;
  return {
    balance: Number(data.balance) || 0, riding: isVehicle(data.riding) ? data.riding : null,
    owned: Array.isArray(data.owned) ? data.owned.filter(isVehicle) : [],
    goods: Array.isArray(data.goods) ? data.goods.flatMap((g: { id?: unknown; price?: unknown }) => (isVehicle(g?.id) ? [{ id: g.id, price: Number(g.price) }] : [])) : [],
  };
}

export async function chooseRide(id: VehicleId | null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('use_ride', { p_ride: id });
  return error ? (error.code === 'P0001' || error.code === '42501' ? error.message : '탈것을 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** night: 야시장 천막(반값, 열린 시간만) · 아니면 발자국 상점(탈것만) */
export async function buyGoods(kind: unknown, id: unknown, expected: unknown, night: boolean): Promise<string | null> {
  if ((kind !== 'deco' && kind !== 'ride') || typeof id !== 'string' || !/^[a-z][a-z0-9-]{1,23}$/.test(id) || !Number.isSafeInteger(expected)) return '잘못된 요청입니다.';
  const { error } = await (await createUserClient()).rpc('night_goods_buy', { p_kind: kind, p_id: id, p_expected: expected, p_night: night });
  return !error ? null : error.code === 'P0001' || error.code === '42501' ? error.message : '사지 못했어요. 잠시 뒤 다시 해 주세요.';
}
