import 'server-only';
import { characterFiles } from '@/lib/characters/files';
import { COSTUMES, forSale, imagePath, JOB, jobPath, LEVEL_GIVEN_LAST, levelText, openSpaces, saleNeedsMedieval, seasonPath, FIRE, NIGHT, SHEEP, XMAS } from '@/lib/characters/model';
import { readHoldings } from '@/lib/characters/store';
import { createUserClient } from '@/lib/supabase/server';

// 광장 발자국 상점 (GAME-72, 2026-12-02 사용자 요청. 2026-12-09 「할인마트」→「발자국 상점」, 캐릭터 칸 추가 GAME-140). 직업 의상·크리스마스 의상(GAME-86, 2026-12-03)을 발자국으로 산다.
// 정가 100, 나온 지 7일 안 된 신상은 20% 파격세일(80). 내가 가진 캐릭터의 의상만. 값·잔액·권한은 DB 함수가 정한다.

export interface ShopItem { character: number; name: string; job: string; costume: ShopCostume; label: string; price: number; now: number; saleUntil: string | null; mine: boolean; owned: boolean; image: string | null; face: string | null }
// 붉은 양(GAME-205): 2027-01-01부터. 그 전에는 DB shop_list가 내보내지 않고 그림 주소도 없다(공개 전 비공개)
export type ShopCostume = 'job' | 'xmas2026' | 'sheep2027' | 'nightmarket2026' | 'newyear2027';
export const SHOP_COSTUMES: readonly string[] = [JOB, XMAS, SHEEP, NIGHT, FIRE];
/** 발자국으로 데려올 수 있는 캐릭터(공개 컬렉션 1~32, GAME-139). 안 모은 캐릭터는 그림을 까맣게 보여 준다(컬렉션 화면과 같게) */
/** level: 레벨로 받는 때(카드의 얻는 방법 글에서, 2026-12-09 사용자 「LV 몇 달성했을때 나오는지도」). 가입 알 6명은 'Lv.2~6' */
export interface ShopCharacter { id: number; name: string; col: string; grade: string; price: number; owned: boolean; image: string | null; level: string | null }
export interface Shop { balance: number; items: ShopItem[]; characters: ShopCharacter[] }

export async function readShop(): Promise<Shop | null> {
  try {
    const [{ data, error }, files, holdings] = await Promise.all([(await createUserClient({ readOnly: true })).rpc('spirit_shop_list'), characterFiles(), readHoldings()]);
    if (error || !data) return null;
    const owned = new Set(holdings?.owned ?? []);
    // 판타지 모험대 캐릭터는 중세 왕국을 연 사람에게만 진열한다(GAME-181). 실제 판매 조건은 DB가 다시 본다
    const medieval = openSpaces(files?.roster ?? [], holdings?.owned ?? []).includes('medieval');
    const characters = (files?.roster ?? []).filter((c) => forSale(c.id) && Number(c.price) > 0 && (medieval || !saleNeedsMedieval(c.id))).map((c) => ({
      id: c.id, name: c.name, col: c.col, grade: c.g, price: Number(c.price), owned: owned.has(c.id), image: files?.url.get(imagePath(c.id)) ?? null, level: c.id <= LEVEL_GIVEN_LAST ? levelText(c.how) : null,
    })).sort((a, b) => Number(a.owned) - Number(b.owned) || a.price - b.price || a.id - b.id);
    // 내가 가진 캐릭터의 의상만 보낸다. 안 모은 캐릭터의 이름·그림이 미리 보이지 않게(2026-12-02 사용자 요청: 캐릭터 스포)
    const items = (data.items as Omit<ShopItem, 'name' | 'job' | 'label' | 'image' | 'face'>[]).filter((i) => i.mine).map((i) => {
      const c = files?.roster.find((r) => r.id === i.character);
      return { ...i, name: c?.name ?? `캐릭터 ${i.character}`, job: c?.job ?? '', label: i.costume === JOB ? `${c?.job ?? ''} 의상` : `${COSTUMES[i.costume]?.icon ?? ''} ${COSTUMES[i.costume]?.name ?? ''} 의상`,
        image: files?.url.get(i.costume === JOB ? jobPath(i.character) : seasonPath(i.costume, i.character, 'stand')) ?? null, face: files?.url.get(imagePath(i.character)) ?? null };
    });
    return { balance: Number(data.balance), items, characters };
  } catch {
    return null;
  }
}

export async function buyMarketItem(character: number, costume: string | null, expected: number | null): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('spirit_shop_buy', { p_character: character, p_costume: costume, p_expected: expected });
  return error ? (error.code === 'P0001' ? error.message : '사지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}
