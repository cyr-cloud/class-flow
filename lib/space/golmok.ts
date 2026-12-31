// 골목 마을 존(GAME-269, 2026-12-23 사용자 「골목 마을 지도 코드 만들어」). 주제는 「데이터로 동네 가게 살리기」, 캐릭터 65~80.
// 길 양옆 가게 골목(사용자가 고른 시안 A · 한옥 기와, generated/characters/golmok/alley-a3.png). 「존 느낌이 다 너무 비슷하면 별로야」 → 한옥 기와 지붕.
// 윗골목(빵집 · 카페 · 시장실 · 꽃집 · 서점 · 식당) · 시계탑 광장 · 아랫골목(정비소 · 골동품 가게 · 탐정 사무소 · 퍼즐 카페) · 쌈지 공원 · 야시장 줄 · 먹자 마당 · 벽화 담벼락.
// 빈 바닥 그림(gmground) 위에 부품을 놓는다. 배치는 시안(golmok/layoutmock.py)을 5400×3600으로 옮긴 것(1152 기준 × 4.6875) — 다른 존과 같은 크기 · 같은 물건 크기(벤치 216).
// 지금은 관리자만: 마을 서버가 spaces에 없는 존은 관리자만 들여보내고(mayEnter), 그림도 관리자에게만 보낸다(lib/space/store.ts). 가게 기능은 아직 없다(걷기 · 앉기만).
// 들어가는 문은 크리에이터 스튜디오 오른쪽 끝(인터뷰 부스와 무대 사이 빈 길) ↔ 골목 왼쪽 가운데 입구 아치. 서버(chat-server/space.mjs)와 같은 값.
import { CATS } from './cats.ts';
import { buildMap, inBand, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

export const GOLMOK_WORLD = { width: 5400, height: 3600 };
/** 걸을 수 있는 땅: 윗줄 가게 밑동 아래부터 */
export const GOLMOK_AREA: Rect = { left: 120, right: 5280, top: 815, bottom: 3480 };
/** 들어오면 서는 곳(입구 아치 안쪽)과 나가는 곳(아치 사이 통로) */
export const GOLMOK_START: Spot = { x: 660, y: 2540 };
export const GOLMOK_EXIT: Spot = { x: 170, y: 2540 };
/** 스튜디오 쪽 문 자리(오른쪽 끝)와 나가면 서는 자리 */
export const GOLMOK_DOOR: Spot = { x: 5190, y: 2550 };
export const GOLMOK_OUTSIDE: Spot = { x: 5020, y: 2550 };
export const GOLMOK_NEAR = 80;
/** 넘어가는 띠: 스튜디오 오른쪽 끝(들어가기) · 골목 입구 아치 폭(나가기). 서버 GATE_BANDS.golmok과 같은 값 */
export const GOLMOK_DOOR_BAND: Rect = { left: 5150, right: 5230, top: 2430, bottom: 2670 };
export const GOLMOK_EXIT_BAND: Rect = { left: 120, right: 230, top: 2420, bottom: 2670 };
export const nearGolmokDoor = (p: Spot) => inBand(p, GOLMOK_DOOR_BAND) || Math.hypot(p.x - GOLMOK_DOOR.x, p.y - GOLMOK_DOOR.y) < GOLMOK_NEAR;
export const nearGolmokExit = (p: Spot) => inBand(p, GOLMOK_EXIT_BAND) || Math.hypot(p.x - GOLMOK_EXIT.x, p.y - GOLMOK_EXIT.y) < GOLMOK_NEAR;

/** 구역 이름(위치 표시 · 미니맵) */
export interface GZone extends Rect { id: string; name: string; icon: string }
export const GOLMOK_ZONES: GZone[] = [
  { id: 'plaza', name: '시계탑 광장', icon: '🕰️', left: 1900, right: 3100, top: 1500, bottom: 2350 },
  { id: 'park', name: '쌈지 공원', icon: '🌳', left: 4350, right: 5280, top: 1450, bottom: 2250 },
  { id: 'market', name: '야시장', icon: '🏮', left: 200, right: 2350, top: 2850, bottom: 3480 },
  { id: 'food', name: '먹자 마당', icon: '🍢', left: 2350, right: 3900, top: 2850, bottom: 3480 },
  { id: 'mural', name: '벽화 담벼락', icon: '🎨', left: 3900, right: 5280, top: 2850, bottom: 3480 },
  { id: 'upper', name: '윗골목', icon: '🏪', left: 120, right: 5280, top: 815, bottom: 1500 },
  { id: 'lower', name: '아랫골목', icon: '🏪', left: 120, right: 5280, top: 2050, bottom: 2850 },
];
export const gzoneOf = (p: Spot): GZone | null => GOLMOK_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;

/** 문을 연 가게(GAME-275). 문 앞에서 E를 누르면 GolmokShop 창이 열린다. char = 가게 주인 */
export type GolmokShopId = 'bakery' | 'cafe' | 'flower' | 'book' | 'food' | 'garage' | 'detective' | 'puzzle';
export const GOLMOK_SHOPS: Record<GolmokShopId, Spot & { label: string; lead: string; char: number }> = {
  bakery: { x: 727, y: 865, label: '🥐 소라 빵집', lead: '예약, 재료, 판매표를 보고 빵집 계산을 도와요. 하루 세 문제예요.', char: 65 },
  cafe: { x: 1500, y: 855, label: '☕ 리키 카페', lead: '주문 기록을 골라내고 줄 세워 찾는 주문을 짚어요. 하루 세 문제예요.', char: 66 },
  flower: { x: 3281, y: 865, label: '💐 단비 꽃집', lead: '그래프를 그려 보고 부탁에 맞는 것을 골라요. 하루 세 문제예요.', char: 67 },
  book: { x: 3994, y: 865, label: '📚 태리 서점', lead: '장부와 책 기록을 살펴 해당하는 줄을 모두 골라요. 하루 세 문제예요.', char: 68 },
  food: { x: 4814, y: 865, label: '🍲 하린 식당', lead: '주문표와 재료표를 번호로 이어 붙여 질문의 답을 구해요. 하루 세 문제예요.', char: 69 },
  garage: { x: 994, y: 2093, label: '🔧 재이 정비소', lead: '차 기록을 비교해 보고 해당하는 줄을 모두 골라요. 하루 세 문제예요.', char: 72 },
  detective: { x: 3455, y: 2093, label: '🔍 도윤 탐정 사무소', lead: '기록을 SQL로 뒤져 오늘 사건의 단서 세 개를 찾아요.', char: 78 },
  puzzle: { x: 4078, y: 2093, label: '🧩 제로 퍼즐 카페', lead: '쿼리 조각을 순서대로 놓아 손님이 원하는 표를 만들어요. 하루 세 문제예요.', char: 77 },
};
export const SHOP_NEAR = 82;
export const golmokShopAt = (p: Spot): GolmokShopId | null => (Object.keys(GOLMOK_SHOPS) as GolmokShopId[]).find((k) => Math.hypot(p.x - GOLMOK_SHOPS[k].x, p.y - GOLMOK_SHOPS[k].y) < SHOP_NEAR) ?? null;

/** 야시장 밤 모드(2026-12-23 사용자 「야시장 밤 모드로」): 금 · 토 · 일 저녁 6시~자정(한국 시간)에는 골목이 네온 밤 그림으로 바뀐다.
 *  그림만 바뀌고 자리 · 막힌 곳은 낮과 같다(밤 그림을 낮 그림과 같은 모양으로 그렸다) */
export function nightMarketOn(now: Date = new Date()): boolean {
  const k = new Date(now.getTime() + 9 * 3600 * 1000), day = k.getUTCDay(), hour = k.getUTCHours();
  return (day === 5 || day === 6 || day === 0) && hour >= 18;
}

/** 야시장이 서는 날(금, 토, 일, 한국 시간). 마을의 입점 신청 자리에 야시장 팻말을 거는 날이다(GAME-338) */
export const nightMarketDay = (now: Date = new Date()): boolean => [5, 6, 0].includes(new Date(now.getTime() + 9 * 3600 * 1000).getUTCDay());

export const NIGHT_HOURS = '금, 토, 일 저녁 6시~자정';
/** 다음에 여는 때를 글로: 「오늘 저녁 6시」 · 「1월 1일 금요일 저녁 6시」(한국 시간). 열려 있으면 「지금 열려 있어요」 */
export function nightMarketNext(now: Date = new Date()): string {
  if (nightMarketOn(now)) return '지금 열려 있어요';
  const k = new Date(now.getTime() + 9 * 3600 * 1000);
  for (let i = 0; i < 7; i++) {
    const d = new Date(k.getTime() + i * 86400_000), w = d.getUTCDay();
    if (w === 5 || w === 6 || w === 0) return i === 0 ? '오늘 저녁 6시' : `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 ${'일월화수목금토'[w]}요일 저녁 6시`;
  }
  return NIGHT_HOURS;
}

/** 야시장 옷 노점(GAME-279): 분홍 천막 앞. 낮에는 「오픈 준비 중」과 여는 때만 보여 준다(2026-12-29 사용자 「평소에도 … 금토일 6시 이후에 열린다고 적어두는게 좋지 않아?」) */
export const NIGHT_STALL = { x: 1444, y: 3235, label: '🏮 야시장 옷 노점' };
/** 노점에 걸어 둔 옷(2026-12-24 「옷 걸어 줘」 → 「진열은 2안이 낫다」). 파는 날(2027-01-01~03)이 지나면 걷는다. 다음 옷은 그림과 날짜만 바꾼다 */
export const NIGHT_RACK = { src: '/space/golmok/night/rack-newyear2027.webp', until: '2027-01-04T00:00:00+09:00' };
export const nightRackOn = (now: number = Date.now()): boolean => now < Date.parse(NIGHT_RACK.until);
/** 파는 천막(GAME-307): 분홍은 옷, 초록은 꾸미기, 파랑은 탈것. 나머지 셋은 학생 천막(GAME-309)을 만들 때까지 「오픈 준비 중」 */
export const NIGHT_STALLS = {
  clothes: { kind: 'gm-stall-pink', x: NIGHT_STALL.x, y: NIGHT_STALL.y, label: NIGHT_STALL.label, day: '🏮 야시장' },
  deco: { kind: 'gm-stall-green', x: 1116, y: 3235, label: '🎀 야시장 꾸미기 노점', day: '🎀 꾸미기' },
  ride: { kind: 'gm-stall-blue', x: 1772, y: 3235, label: '🛵 야시장 탈것 노점', day: '🛵 탈것' },
} as const;
/** 판매 랭킹 게시판 앞(GAME-356) */
export const RANK_AT: Spot = { x: 2559, y: 3260 };
export const nearRank = (p: Spot) => Math.hypot(p.x - RANK_AT.x, p.y - RANK_AT.y) < 170;
export type NightStallId = keyof typeof NIGHT_STALLS;
export const nearNightStall = (p: Spot): NightStallId | null => (Object.keys(NIGHT_STALLS) as NightStallId[]).find((k) => Math.hypot(p.x - NIGHT_STALLS[k].x, p.y - NIGHT_STALLS[k].y) < 150) ?? null;
/** 꾸미기 · 탈것 노점 판 위에 올려 두는 물건: 천막 가운데에서 옆으로(dx) · 폭(w) */
export const STALL_GOODS: Record<'deco' | 'ride', { src: string; dx: number; w: number }[]> = {
  deco: [{ src: '/space/deco/mask-fox.webp', dx: -66, w: 56 }, { src: '/space/deco/hat-candy.webp', dx: 0, w: 74 }, { src: '/space/deco/pin-lantern.webp', dx: 66, w: 50 }],
  ride: [{ src: '/space/ride/bungeo.webp', dx: -68, w: 88 }, { src: '/space/ride/cloud.webp', dx: 0, w: 84 }, { src: '/space/ride/scooter.webp', dx: 68, w: 84 }],
};

/** 그림 파일(public/space/golmok/day · night 아래). gm-bigtree는 gm-tree 그림을 크게 쓴다 */
export const GOLMOK_FILES = ['gm-bakery', 'gm-cafe', 'gm-office', 'gm-flower', 'gm-book', 'gm-food', 'gm-garage', 'gm-antique', 'gm-detective', 'gm-puzzle', 'gm-arch', 'gm-archl', 'gm-wall',
  'gm-clock', 'gm-cart', 'gm-rank', 'gm-gacha', 'gm-lamp', 'gm-tree', 'gm-blossom', 'gm-planter', 'gm-bike',
  'gm-stall-red', 'gm-stall-yellow', 'gm-stall-green', 'gm-stall-pink', 'gm-stall-blue', 'gm-stall-purple',
  'gm-rtable', 'gm-chair', 'gm-stable', 'gm-stool', 'gm-ltable', 'gm-lbench', 'gm-bench', 'gm-mat'] as const;
/** 화면에 보낼 그림 주소: 낮은 gm-*, 밤은 gmn-*, 바닥은 gmground · gmnground */
export function golmokArt(): Record<string, string> {
  const out: Record<string, string> = { gmground: '/space/golmok/day/ground.webp', gmnground: '/space/golmok/night/ground.webp' };
  for (const n of GOLMOK_FILES) { out[n] = `/space/golmok/day/${n}.webp`; out[`gmn-${n.slice(3)}`] = `/space/golmok/night/${n}.webp`; }
  for (const c of CATS) out[`npc-${c.id}`] = `/space/golmok/cats/${c.id}.webp`; // 말 걸기 · 퀴즈 창의 고양이 얼굴
  out['gm-bigtree'] = out['gm-tree']; out['gmn-bigtree'] = out['gmn-tree'];
  return out;
}
/** 네온 빛 그림(public/space/golmok/glow/<종류>-<sign|tube>.webp, generated/characters/golmok/night/makeglow.py). 원본보다 사방으로 긴 변의 이만큼 넓다 */
export const GLOW_PAD = 0.12;
const GLOW_SIGN = ['gm-bakery', 'gm-cafe', 'gm-book', 'gm-food', 'gm-garage', 'gm-antique', 'gm-detective', 'gm-puzzle', 'gm-archl', 'gm-wall', 'gm-lamp', 'gm-cart',
  'gm-stall-red', 'gm-stall-yellow', 'gm-stall-green', 'gm-stall-pink', 'gm-stall-blue', 'gm-stall-purple'];
const GLOW_TUBE = ['gm-bakery', 'gm-cafe', 'gm-office', 'gm-book', 'gm-food', 'gm-garage', 'gm-antique', 'gm-detective', 'gm-puzzle', 'gm-archl', 'gm-wall',
  'gm-stall-red', 'gm-stall-yellow', 'gm-stall-green', 'gm-stall-pink', 'gm-stall-blue', 'gm-stall-purple'];
export const glowOf = (kind: string): ('tube' | 'sign')[] => [...(GLOW_TUBE.includes(kind) ? ['tube' as const] : []), ...(GLOW_SIGN.includes(kind) ? ['sign' as const] : [])];
/** 밤이면 밤 그림 이름 */
export const golmokKind = (kind: string, night: boolean) => (night && kind.startsWith('gm-') ? `gmn-${kind.slice(3)}` : kind);

/** 시안과 같은 자리(발밑 가운데) */
const PLACED: { kind: Kind; x: number; y: number }[] = [
  { kind: 'gm-blossom', x: 328, y: 281 },
  { kind: 'gm-tree', x: 5250, y: 375 },
  { kind: 'gm-tree', x: 141, y: 422 },
  { kind: 'gm-tree', x: 1969, y: 422 },
  { kind: 'gm-tree', x: 2859, y: 422 },
  { kind: 'gm-bakery', x: 727, y: 806 },
  { kind: 'gm-lamp', x: 1125, y: 806 },
  { kind: 'gm-cafe', x: 1500, y: 806 },
  { kind: 'gm-lamp', x: 1922, y: 806 },
  { kind: 'gm-lamp', x: 2930, y: 806 },
  { kind: 'gm-flower', x: 3281, y: 806 },
  { kind: 'gm-lamp', x: 3609, y: 806 },
  { kind: 'gm-book', x: 3994, y: 806 },
  { kind: 'gm-lamp', x: 4383, y: 806 },
  { kind: 'gm-food', x: 4814, y: 806 },
  { kind: 'gm-office', x: 2461, y: 825 },
  { kind: 'gm-chair', x: 1228, y: 938 },
  { kind: 'gm-rtable', x: 1350, y: 938 },
  { kind: 'gm-chair', x: 1472, y: 938 },
  { kind: 'gm-chair', x: 1528, y: 938 },
  { kind: 'gm-rtable', x: 1650, y: 938 },
  { kind: 'gm-chair', x: 1772, y: 938 },
  { kind: 'gm-ltable', x: 3806, y: 956 },
  { kind: 'gm-ltable', x: 4144, y: 956 },
  { kind: 'gm-stool', x: 4542, y: 956 },
  { kind: 'gm-stable', x: 4664, y: 956 },
  { kind: 'gm-stool', x: 4786, y: 956 },
  { kind: 'gm-stool', x: 4847, y: 956 },
  { kind: 'gm-stable', x: 4969, y: 956 },
  { kind: 'gm-stool', x: 5091, y: 956 },
  { kind: 'gm-lbench', x: 3806, y: 1050 },
  { kind: 'gm-lbench', x: 4144, y: 1050 },
  { kind: 'gm-chair', x: 1228, y: 1106 },
  { kind: 'gm-rtable', x: 1350, y: 1106 },
  { kind: 'gm-chair', x: 1472, y: 1106 },
  { kind: 'gm-chair', x: 1528, y: 1106 },
  { kind: 'gm-rtable', x: 1650, y: 1106 },
  { kind: 'gm-chair', x: 1772, y: 1106 },
  { kind: 'gm-stool', x: 4542, y: 1125 },
  { kind: 'gm-stable', x: 4664, y: 1125 },
  { kind: 'gm-stool', x: 4786, y: 1125 },
  { kind: 'gm-stool', x: 4847, y: 1125 },
  { kind: 'gm-stable', x: 4969, y: 1125 },
  { kind: 'gm-stool', x: 5091, y: 1125 },
  { kind: 'gm-bigtree', x: 4969, y: 1650 },
  { kind: 'gm-bench', x: 2231, y: 1706 },
  { kind: 'gm-bench', x: 2766, y: 1706 },
  { kind: 'gm-bench', x: 4725, y: 1800 },
  { kind: 'gm-bench', x: 5175, y: 1800 },
  { kind: 'gm-clock', x: 2494, y: 1931 },
  { kind: 'gm-mat', x: 4903, y: 1969 },
  { kind: 'gm-mat', x: 5166, y: 2016 },
  { kind: 'gm-lamp', x: 703, y: 2034 },
  { kind: 'gm-garage', x: 994, y: 2034 },
  { kind: 'gm-lamp', x: 1312, y: 2034 },
  { kind: 'gm-antique', x: 1617, y: 2034 },
  { kind: 'gm-detective', x: 3455, y: 2034 },
  { kind: 'gm-lamp', x: 3750, y: 2034 },
  { kind: 'gm-puzzle', x: 4078, y: 2034 },
  { kind: 'gm-lamp', x: 4383, y: 2034 },
  { kind: 'gm-bench', x: 2147, y: 2044 },
  { kind: 'gm-bench', x: 2841, y: 2044 },
  { kind: 'gm-mat', x: 4603, y: 2081 },
  { kind: 'gm-gacha', x: 3131, y: 2091 },
  { kind: 'gm-bench', x: 2494, y: 2184 },
  { kind: 'gm-tree', x: 5297, y: 2625 },
  // 입구 아치는 아랫골목 왼쪽 끝 길 위에 선다(지나갈 수 있다). 2026-12-23 사용자 「문이 너무 정면인거가툰데」 → 왼쪽 ↔ 오른쪽으로 지나가는 옆모습 아치(스튜디오 왼쪽 문과 같은 방식)
  { kind: 'gm-archl', x: 210, y: 2700 },
  { kind: 'gm-tree', x: 120, y: 2990 },
  { kind: 'gm-ltable', x: 3122, y: 2981 },
  { kind: 'gm-ltable', x: 3591, y: 2981 },
  { kind: 'gm-lbench', x: 3122, y: 3056 },
  { kind: 'gm-lbench', x: 3591, y: 3056 },
  { kind: 'gm-wall', x: 4641, y: 3150 },
  { kind: 'gm-stall-red', x: 441, y: 3169 },
  { kind: 'gm-stall-yellow', x: 778, y: 3169 },
  { kind: 'gm-stall-green', x: 1116, y: 3169 },
  { kind: 'gm-stall-pink', x: 1444, y: 3169 },
  { kind: 'gm-stall-blue', x: 1772, y: 3169 },
  { kind: 'gm-stall-purple', x: 2100, y: 3169 },
  { kind: 'gm-rank', x: 2559, y: 3206 }, // 손수레 자리에 판매 랭킹(GAME-356, 2026-12-31 사용자 「이걸 게시판으로 바꾸면 되지않으려나?」)
  { kind: 'gm-ltable', x: 3122, y: 3234 },
  { kind: 'gm-ltable', x: 3591, y: 3234 },
  { kind: 'gm-lbench', x: 3122, y: 3309 },
  { kind: 'gm-lbench', x: 3591, y: 3309 },
  { kind: 'gm-blossom', x: 5109, y: 3469 },
];
export const GOLMOK: GameMap = buildMap(PLACED, GOLMOK_AREA);
