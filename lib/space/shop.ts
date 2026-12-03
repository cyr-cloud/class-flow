import 'server-only';
import { characterFiles } from '@/lib/characters/files';
import { COSTUMES, costumePath, imagePath, jobPath, XMAS } from '@/lib/characters/model';
import { createUserClient } from '@/lib/supabase/server';

// 광장 할인마트 (GAME-72, 2026-12-02 사용자 요청). 직업 의상·크리스마스 의상(GAME-86, 2026-12-03)을 발자국으로 산다.
// 정가 100, 나온 지 7일 안 된 신상은 20% 파격세일(80). 내가 가진 캐릭터의 의상만. 값·잔액·권한은 DB 함수가 정한다.

export interface ShopItem { character: number; name: string; job: string; costume: ShopCostume; label: string; price: number; now: number; saleUntil: string | null; mine: boolean; owned: boolean; image: string | null; face: string | null }
export type ShopCostume = 'job' | 'xmas2026';
export const SHOP_COSTUMES: readonly string[] = ['job', XMAS];
export interface Shop { balance: number; items: ShopItem[] }

export async function readShop(): Promise<Shop | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('shop_list');
    if (error || !data) return null;
    const files = await characterFiles();
    // 내가 가진 캐릭터의 의상만 보낸다. 안 모은 캐릭터의 이름·그림이 미리 보이지 않게(2026-12-02 사용자 요청: 캐릭터 스포)
    const items = (data.items as Omit<ShopItem, 'name' | 'job' | 'label' | 'image' | 'face'>[]).filter((i) => i.mine).map((i) => {
      const c = files?.roster.find((r) => r.id === i.character);
      return { ...i, name: c?.name ?? `캐릭터 ${i.character}`, job: c?.job ?? '', label: i.costume === XMAS ? `${COSTUMES[XMAS].icon} ${COSTUMES[XMAS].name} 의상` : `${c?.job ?? ''} 의상`,
        image: files?.url.get(i.costume === XMAS ? costumePath(i.character, 'stand') : jobPath(i.character)) ?? null, face: files?.url.get(imagePath(i.character)) ?? null };
    });
    return { balance: Number(data.balance), items };
  } catch {
    return null;
  }
}

/** 산다. 막히면 오류 글 */
export async function buyCostume(character: number, costume: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('shop_buy', { p_character: character, p_costume: costume });
  return error ? (error.code === 'P0001' ? error.message : '사지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
