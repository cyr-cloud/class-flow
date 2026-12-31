// 판타지 모험대 존(2026-12-06 사용자 「일단 판타지 존부터 만들자, 길드 의뢰판이랑」).
// 빈 바닥 그림(fground, 길·마당만 그린 숲 마을) 위에 건물·소품·좌석을 놓는다. 크기는 다른 존과 같은 5400×3600.
// 배치는 사용자가 확정한 시안(generated/characters/fantasy/layout-mock.png, layoutmock.py)과 같은 좌표.
// 마을이 아니라 중세 왕국 아래 가운데(왕좌의 뜰 뒤) 나무 아치로 들어온다(사용자 「입구는 중세왕국이랑 이어도 되지않아?」).
// 테스트가 끝날 때까지 관리자만 들어간다(사용자 「아직 판타지 마을 존과 캐릭터는 아무에게도 열지 말아줘」).
// 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { at, buildMap, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

export const FANTASY_WORLD = { width: 5400, height: 3600 };
export const FANTASY_AREA: Rect = { left: 160, right: 5280, top: 300, bottom: 3480 };
/** 들어오면 서는 곳(오른쪽 가운데 나무 아치 안쪽, 길드 마당 앞)과 나가는 곳(나무 아치) */
export const FANTASY_START: Spot = { x: 5000, y: 1880 };
export const FANTASY_EXIT: Spot = { x: 5200, y: 1880 };
/** 중세 왕국 안 판타지 문(왼쪽 끝 길의 나무 아치, 2026-12-07 옮김)과, 판타지에서 나가면 서는 중세 왕국 자리 */
export const FANTASY_DOOR: Spot = { x: 260, y: 1470 };
export const FANTASY_OUTSIDE: Spot = { x: 460, y: 1490 };
export const FANTASY_NEAR = 80;
/** 판타지 모험대는 양쪽 나무 아치 앞에서만 오간다. */
export const nearExit = (p: Spot) => Math.hypot(p.x - FANTASY_EXIT.x, p.y - FANTASY_EXIT.y) < FANTASY_NEAR;
export const nearFantasyDoor = (p: Spot) => Math.hypot(p.x - FANTASY_DOOR.x, p.y - FANTASY_DOOR.y) < FANTASY_NEAR;

/** 책상 하나 = 의자 둘(뒤) + 책상(앞) */
const desks = (kind: Kind, ...spots: [number, number][]) => [...at('fchair', ...spots.flatMap(([x, y]): [number, number][] => [[x - 54, y - 62], [x + 54, y - 62]])), ...at(kind, ...spots)];
/** 그루터기 탁자 하나 = 양옆 버섯 의자 + 탁자 */
const mush = (...spots: [number, number][]) => [...at('mushstool', ...spots.flatMap(([x, y]): [number, number][] => [[x - 82, y], [x + 82, y]])), ...at('stump', ...spots.map(([x, y]): [number, number] => [x, y + 8]))];

export const CAVE_ENTRANCE = { x: 760, y: 2960 };
export const nearCaveEntrance = (p: Spot) => Math.abs(p.x - CAVE_ENTRANCE.x) <= 120
  && p.y >= CAVE_ENTRANCE.y + 8 && p.y <= CAVE_ENTRANCE.y + 140;

const SPIRIT_WORKSHOP = { x: 2150, y: 2860 };
export const nearSpiritWorkshop = (p: Spot) => Math.abs(p.x - SPIRIT_WORKSHOP.x) <= 92
  && p.y >= SPIRIT_WORKSHOP.y + 8 && p.y <= SPIRIT_WORKSHOP.y + 135;

export const FANTASY_BRIDGE = { x: 4370, y: 3020 };
const BRIDGE_PATH = { halfWidth: 150, top: 2938, bottom: 3000, rise: 72 };

// Map positions stay at ground level. Only the character drawing follows the deck.
function bridgeDeckHeight(x: number): number {
  const progress = (x - FANTASY_BRIDGE.x) / BRIDGE_PATH.halfWidth;
  return BRIDGE_PATH.rise * Math.max(0, 1 - progress * progress);
}

export function onFantasyBridge(p: Spot): boolean {
  return Math.abs(p.x - FANTASY_BRIDGE.x) < BRIDGE_PATH.halfWidth
    && p.y >= BRIDGE_PATH.top && p.y <= BRIDGE_PATH.bottom;
}

export function fantasyBridgeLift(p: Spot): number {
  return onFantasyBridge(p) ? bridgeDeckHeight(p.x) : 0;
}

export function fantasyBridgeTarget(p: Spot): Spot {
  const ground = { x: p.x, y: p.y + bridgeDeckHeight(p.x) };
  return onFantasyBridge(ground) ? ground : p;
}

const PLACED: { kind: Kind; x: number; y: number }[] = [
  // 입구(오른쪽 가운데 나무 아치)
  ...at('treearch', [5180, 1860]),
  // 모험가 길드(오른쪽): 길드 건물 · 의뢰판 · 탁자 여섯(12자리) · 길드장 의자
  ...at('guild', [4150, 1420]), ...at('qboard', [3560, 1600]), ...at('owlchair', [4760, 1560]),
  ...desks('gtable', [3600, 1960], [4100, 1960], [4600, 1960], [3600, 2280], [4100, 2280], [4600, 2280]),
  ...at('flantern', [3330, 1640], [4880, 1700], [3330, 2350]),
  // 모닥불 광장(가운데): 모닥불 · 통나무 벤치 넷(8자리, 모두 앞을 본다) · 줄등
  ...at('campfire', [2390, 1820]), ...at('logbench', [2140, 1600], [2640, 1600], [1960, 1900], [2820, 1900]), ...at('stringpole', [1880, 1560], [2900, 1560]),
  // 별의 탑 도서관(왼쪽 위): 탑 · 책상 여섯(12자리)
  ...at('startower', [1060, 1080]), ...desks('sdesk', [560, 1380], [1060, 1380], [1560, 1380], [560, 1660], [1060, 1660], [1560, 1660]),
  ...at('flantern', [330, 1150], [1800, 1150]),
  // 정령의 샘(위 가운데): 절벽 폭포 · 돌 벤치 둘(4자리)
  ...at('cliff', [2935, 560]), ...at('stbench', [2450, 1080], [3420, 1080]), ...at('ferns', [2300, 700], [3600, 700]),
  // 정령 공방 · 여우 상점(아래): 버섯 의자 탁자 셋(6자리)
  ...at('alchemy', [SPIRIT_WORKSHOP.x, SPIRIT_WORKSHOP.y]), ...at('fshop', [2950, 2840]), ...mush([1900, 3200], [2550, 3200], [3200, 3200]),
  // 동굴(왼쪽 아래, 다음 단계 협동 보스 자리) · 오두막 · 다리
  ...at('cave', [CAVE_ENTRANCE.x, CAVE_ENTRANCE.y]), ...at('fcottage', [820, 2230], [4800, 820], [3745, 2875]), ...at('ghouse', [4950, 3050]), ...at('logbridge', [FANTASY_BRIDGE.x, FANTASY_BRIDGE.y]),
  ...at('ftree', [300, 640], [1900, 620], [3700, 560], [5150, 1300], [5150, 2350], [200, 1790], [1700, 2200], [2880, 2480], [1350, 3380], [4400, 3450], [4300, 950]),
  ...at('bigmush', [1950, 900], [3150, 2620], [1300, 2500], [4500, 2650], [300, 3400]), ...at('ferns', [900, 2050], [3100, 2300], [5200, 2700]),
];

/** 바닥 그림의 샘(연못)과 시냇물은 걸어 들어가지 못한다. 시냇물은 통나무 다리로만 건넌다.
 * 다리는 처음에 물이 가로로 흐르는 곳(3900, 3200)에 가로로 놓여 물가에 걸쳐 있었다 → 2026-12-07 사용자 「다리가 왜이래」로
 * 물이 세로로 꺾이는 굽이(4370, 3020)로 옮기고 크게 했다. 물 칸은 바닥 그림의 물빛을 100px 줄마다 재서 잡고, 다리 위(y 2930~3000)만 비운다 */
const WATER: Rect[] = [
  { left: 2440, right: 3430, top: 440, bottom: 870 },
  { left: 2500, right: 2950, top: 3330, bottom: 3600 },
  { left: 2950, right: 3400, top: 3180, bottom: 3470 },
  { left: 3400, right: 3500, top: 3342, bottom: 3545 },
  { left: 3500, right: 3600, top: 3234, bottom: 3514 },
  { left: 3600, right: 3700, top: 3173, bottom: 3476 },
  { left: 3700, right: 3800, top: 3140, bottom: 3404 },
  { left: 3800, right: 3900, top: 3116, bottom: 3314 },
  { left: 3900, right: 4000, top: 3098, bottom: 3295 },
  { left: 4000, right: 4100, top: 3077, bottom: 3268 },
  { left: 4100, right: 4200, top: 3048, bottom: 3257 },
  { left: 4200, right: 4300, top: 3000, bottom: 3245 },
  { left: 4300, right: 4400, top: 2816, bottom: 2930 }, { left: 4300, right: 4400, top: 3000, bottom: 3207 },
  { left: 4400, right: 4500, top: 2771, bottom: 2930 }, { left: 4400, right: 4500, top: 3000, bottom: 3173 },
  { left: 4500, right: 4600, top: 2737, bottom: 2930 }, { left: 4500, right: 4600, top: 3000, bottom: 3071 },
  { left: 4600, right: 4700, top: 2719, bottom: 2892 },
  { left: 4700, right: 4800, top: 2684, bottom: 2860 },
  { left: 4800, right: 4900, top: 2626, bottom: 2827 },
  { left: 4900, right: 5000, top: 2599, bottom: 2801 },
  { left: 5000, right: 5100, top: 2575, bottom: 2765 },
  { left: 5100, right: 5200, top: 2564, bottom: 2704 },
  { left: 5200, right: 5300, top: 2548, bottom: 2686 },
  { left: 5300, right: 5400, top: 2533, bottom: 2672 },
];

export const FANTASY: GameMap = buildMap(PLACED, FANTASY_AREA, { blocks: WATER });

/** 구역 이름(위치 표시 · 미니맵). 야외라 대화는 존 전체에 들린다 */
export interface FZone extends Rect { id: string; name: string }
export const FANTASY_ZONES: FZone[] = [
  { id: 'tower', name: '별의 탑 도서관', left: 160, right: 1900, top: 300, bottom: 1900 },
  { id: 'spring', name: '정령의 샘', left: 1900, right: 3700, top: 300, bottom: 1300 },
  { id: 'campfire', name: '모닥불 광장', left: 1900, right: 3100, top: 1300, bottom: 2300 },
  { id: 'guild', name: '작전본부', left: 3100, right: 5280, top: 1300, bottom: 2400 },
  { id: 'workshop', name: '정령 공방과 상점', left: 1500, right: 3600, top: 2400, bottom: 3480 },
  { id: 'cave', name: '동굴 입구', left: 160, right: 1500, top: 2400, bottom: 3480 },
];
export const fzoneOf = (p: Spot): FZone | null => FANTASY_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;

/** 모닥불 캠프(2026-12-07 사용자 「사람이 모이면 불이 커지는 기능」, 결정: 벤치에 앉은 사람 수 · 보너스 없음).
 *  모닥불 광장 벤치(8자리)에 앉거나 앉아서 집중하는 사람 수 → 불 단계 0~3. 0~1명 그대로, 2~3명 1, 4~5명 2, 6명 이상 3 */
export const campfireSitters = (people: (Spot & { sit?: boolean; focus?: unknown; place?: string })[]) =>
  people.filter((p) => p.place === 'fantasy' && (p.sit || p.focus) && fzoneOf(p)?.id === 'campfire').length;
export const campfireLevel = (n: number) => (n >= 6 ? 3 : n >= 4 ? 2 : n >= 2 ? 1 : 0);
/** 단계별 모닥불 그림(2026-12-07 사용자 「그냥 크기별로 이미지를 뽑는게 나을거같은데」). 돌·장작은 같고 불꽃만 커진다.
 *  w·h·cx는 campfire.webp(245×260)와 같은 비율의 그림 픽셀: 화면에는 지도 크기(300×318)에 맞춰 같은 배율로 키운다. cx = 돌 둘레 가운데 */
export const CAMPFIRE_LOOKS = [
  { file: 'campfire', w: 245, h: 260, cx: 121 },
  { file: 'campfire2', w: 245, h: 288, cx: 121 },
  { file: 'campfire3', w: 246, h: 330, cx: 121 },
  { file: 'campfire4', w: 248, h: 416, cx: 123 },
] as const;
/** 길드장 의자(부엉이 의자). 앉으면 「길드장 자리」로 보인다 */
export const GUILD_SEAT: Spot = { x: 4760, y: 1562 };
export const atGuildSeat = (p: Spot) => Math.hypot(p.x - GUILD_SEAT.x, p.y - GUILD_SEAT.y) < 12;
/** 작전본부 의자: 탁자 여섯의 12자리 + 본부장 의자. 여기 앉아야 팀원 부르기 · 팀 텔레파시가 뜬다
 *  (2026-12-14 사용자 「왜 여기 앉아도 팀 텔레파시가 떠?」 — 본부 구역 바닥에 앉아도 떴다). 자리는 PLACED의 gtable · world.ts SEATS와 같다 */
export const HQ_SEATS: Spot[] = [...([[3600, 1960], [4100, 1960], [4600, 1960], [3600, 2280], [4100, 2280], [4600, 2280]] as const)
  .flatMap(([x, y]) => [{ x: x - 54, y: y - 60 }, { x: x + 54, y: y - 60 }]), GUILD_SEAT];
export const atHqSeat = (p: Spot) => HQ_SEATS.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < 16);
/** 의뢰판 앞에 서면 「📜 의뢰판 보기」 */
export const QUEST_BOARD: Spot = { x: 3560, y: 1660 };
export const nearQuestBoard = (p: Spot) => Math.hypot(p.x - QUEST_BOARD.x, p.y - QUEST_BOARD.y) < 150;

/** 정령의 샘 물가(연못 둘레 130px). 여기서 E를 누르면 표식 한도가 1시간 동안 10회(GAME-166k) */
export const nearSpring = (p: Spot) => p.x >= 2310 && p.x <= 3560 && p.y >= 310 && p.y <= 1000;
