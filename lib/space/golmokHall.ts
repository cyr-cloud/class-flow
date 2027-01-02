import { GOLMOK, GOLMOK_SHOPS, type GolmokShopId } from './golmok.ts';

// 골목 시장실과 가게 단골 도장(GAME-360, 2027-01-02 사용자 「둘부터 만들어」, 질문지 「두 문제에 하나, 모두 18문제」 「두 문제 맞힌 날 하나, 다섯 개」).
// 숫자와 판정은 모두 DB(yuco-store 202701021000_golmok_lights.sql)에 있고, 여기에는 자리와 이름만 둔다.

/** 시장실 문 앞 */
export const HALL_AT = { x: 2461, y: 885 };
export const nearHall = (p: { x: number; y: number }) => Math.hypot(p.x - HALL_AT.x, p.y - HALL_AT.y) < 130;

export interface Lights {
  day: string; /** 오늘 골목에서 맞힌 문제 */ right: number; /** 가로등 하나에 필요한 수(사람이 늘면 저절로 커진다) */ per: number; lamps: number; lit: number;
  /** 내가 맞힌 수 */ mine: number; bonus: number; got: boolean; won?: number;
  shops: Record<GolmokShopId | 'cats', number> & { /** 뽑기(SQL 빈칸). 예전 DB에는 없다 */ blank?: number }; /** 지난 7일, 오늘이 맨 뒤 */ week: { day: string; n: number }[];
}
/** board: 받은 도장판 수(예전 DB에는 없다). item, won: 방금 받은 물건과 발자국 */
/** item: 이번 판에서 받을 물건(아직 안 받은 선물 중 첫째, 다 받았으면 null). 선물 목록은 DB golmok_stamp_items에 있다(GAME-361b) */
export interface ShopStamps { n: number; today: boolean; got: boolean; board?: number; item?: string | null }
export interface Stamps { need: number; steps?: number; title?: number; shops: Record<GolmokShopId, ShopStamps>; shop?: GolmokShopId; item?: string | null; won?: number }

/** 지금 도장판: 몇 번째 판인지, 칸이 몇 개 찼는지, 다 차면 무엇을 받는지(GAME-361: 첫 판 모자, 둘째 판 꼬리와 발자국, 그 뒤로 발자국) */
export function boardOf(shop: GolmokShopId, s: ShopStamps, need: number): { no: number; filled: number; ready: boolean; item: string | null; steps: boolean } {
  const done = s.board ?? (s.got ? 1 : 0), left = Math.max(0, s.n - done * need);
  return { no: done + 1, filled: Math.min(need, left), ready: left >= need, item: s.item !== undefined ? s.item : done === 0 ? STAMP_GIFTS[shop] : done === 1 ? STAMP_TAILS[shop] : null, steps: done >= 1 };
}

/** 첫 도장판의 물건(꾸미기 id와 이름은 lib/space/decoList.ts). 화면은 DB가 준 item을 먼저 쓴다 */
export const STAMP_GIFTS: Record<GolmokShopId, string> = {
  bakery: 'gm-baker', cafe: 'gm-beret', flower: 'gm-wreath', book: 'gm-book', food: 'gm-pot', garage: 'gm-goggles', detective: 'gm-sleuth', puzzle: 'gm-jigsaw',
};
/** 두 번째 도장판의 꼬리 */
export const STAMP_TAILS: Record<GolmokShopId, string> = {
  bakery: 'gm-tail-cat', cafe: 'gm-tail-shiba', flower: 'gm-tail-bunny', book: 'gm-tail-fox', food: 'gm-tail-raccoon', garage: 'gm-tail-dino', detective: 'gm-tail-squirrel', puzzle: 'gm-tail-dragon',
};
export const SHOP_IDS = Object.keys(GOLMOK_SHOPS) as GolmokShopId[];

/** 가로등이 켜지는 순서: 윗골목 왼쪽부터, 그다음 아랫골목 */
export const LAMPS = GOLMOK.props.filter((p) => p.kind === 'gm-lamp').sort((a, b) => a.y - b.y || a.x - b.x);

const placeName = (k: GolmokShopId | 'cats' | 'blank') => (k === 'cats' ? '🐾 길고양이 퀴즈' : k === 'blank' ? '🔮 SQL 빈칸 뽑기' : GOLMOK_SHOPS[k].label);
/** 막대로 그릴 줄: 많이 푼 순서. 같으면 가게 순서 */
export const shopRows = (s: Lights['shops']) => ([...SHOP_IDS, 'cats' as const, ...(s.blank === undefined ? [] : ['blank' as const])]).map((id) => ({ id, label: placeName(id), n: s[id] ?? 0 })).sort((a, b) => b.n - a.n);

/** 현황판을 읽은 한두 마디. 숫자에서 바로 나오는 말만 한다 */
export function readBoard(l: Lights): string[] {
  const out: string[] = [], rows = shopRows(l.shops), top = rows.filter((r) => r.n > 0 && r.n === rows[0].n);
  if (top.length === 1) out.push(`오늘 가장 많이 푼 곳은 ${top[0].label}, ${top[0].n}문제예요.`);
  else if (top.length > 1) out.push(`오늘은 ${top.length}곳이 ${top[0].n}문제로 똑같이 가장 많아요.`);
  const past = l.week.slice(0, -1), avg = past.length ? Math.round((past.reduce((s, d) => s + d.n, 0) / past.length) * 10) / 10 : 0;
  if (avg > 0 || l.right > 0) out.push(`지난 ${past.length}일 평균은 하루 ${avg}문제예요. 오늘은 ${l.right === avg ? '평균과 같아요' : l.right > avg ? `평균보다 ${Math.round((l.right - avg) * 10) / 10}문제 많아요` : `평균보다 ${Math.round((avg - l.right) * 10) / 10}문제 적어요`}.`);
  return out;
}
/** 다음 가로등까지 남은 문제 */
export const toNext = (l: Lights) => (l.lit >= l.lamps ? 0 : (l.lit + 1) * l.per - l.right);
