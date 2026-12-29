import 'server-only';
import { characterFiles } from '@/lib/characters/files';
import { COSTUMES, seasonPath } from '@/lib/characters/model';
import { createUserClient } from '@/lib/supabase/server';

// 골목 야시장 노점(GAME-279, 2026-12-23 사용자 「야시장 들어올수있는사람만 반값」). 물건 · 값 · 여는 시간은 DB night_market이 정한다.
// 그림은 내가 가진 캐릭터의 옷만 보낸다(발자국 상점과 같은 기준: 안 모은 캐릭터 스포 방지)
export interface NightItem { character: number; costume: string; label: string; name: string; /** 정가 */ price: number; /** 야시장 값 */ now: number; ends: string; mine: boolean; owned: boolean; image: string | null }
/** 꾸미기 · 탈것 천막(GAME-307). have: 가진 수 */
export interface NightGood { kind: 'deco' | 'ride'; id: string; price: number; now: number; have: number }
export interface NightMarket { open: boolean; balance: number; items: NightItem[]; goods: NightGood[] }

export async function readNight(): Promise<NightMarket | null> {
  const [{ data, error }, files] = await Promise.all([(await createUserClient({ readOnly: true })).rpc('night_market'), characterFiles()]);
  if (error || !data) return null;
  return { open: data.open === true, balance: Number(data.balance), goods: Array.isArray(data.goods) ? data.goods as NightGood[] : [], items: (data.items as Omit<NightItem, 'label' | 'name' | 'image'>[]).map((i) => ({
    ...i, label: `${COSTUMES[i.costume]?.icon ?? ''} ${COSTUMES[i.costume]?.name ?? ''} 의상`,
    name: i.mine ? files?.roster.find((r) => r.id === i.character)?.name ?? '' : '아직 못 만난 캐릭터', image: i.mine ? files?.url.get(seasonPath(i.costume, i.character, 'stand')) ?? null : null })) };
}

/** 산다. 문제가 있으면 안내 글을 돌려준다 */
export async function buyNight(character: unknown, costume: unknown, expected: unknown): Promise<string | null> {
  if (!Number.isInteger(character) || typeof costume !== 'string' || !Object.hasOwn(COSTUMES, costume) || !Number.isSafeInteger(expected)) return '잘못된 요청입니다.';
  const { error } = await (await createUserClient()).rpc('night_market_buy', { p_character: character, p_costume: costume, p_expected: expected });
  return !error ? null : error.code === 'P0001' || error.code === '42501' ? error.message : '사지 못했어요. 잠시 뒤 다시 해 주세요.';
}
