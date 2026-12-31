// 우주 연구소 존(GAME-350, 2027-01-01 사용자 「우주연구소 이어서 만들어줘」, 지도 시안 A 「별 사이에 떠 있는 섬」 확정).
// 존 전체에서 걷지 않고 둥둥 떠다닌다(lib/space/drift.ts). 크기는 다른 존과 같은 5400×3600, 건물도 다른 존 크기(폭 600~900).
// 위: 관측소, 관제실, AI 연구실. 가운데: 도착 게이트, 무중력 광장, 출항장. 아래: 온실과 식당, 로봇 정비소, 통신실과 웜홀.
// 지금은 관리자만 들어간다: 마을 서버가 spaces에 없는 존은 관리자만 들여보내고(mayEnter), 화면도 관리자에게만 문을 보인다. 시설 기능은 아직 없다.
// 들어가는 문은 골목 마을 아랫골목 오른쪽 끝 ↔ 우주 왼쪽 도착 게이트. 서버(chat-server/space.mjs)와 같은 값.
import { buildMap, inBand, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

export const COSMOS_WORLD = { width: 5400, height: 3600 };
export const COSMOS_AREA: Rect = { left: 230, right: 5170, top: 1020, bottom: 3300 };
export const COSMOS_START: Spot = { x: 900, y: 2230 };
export const COSMOS_EXIT: Spot = { x: 620, y: 2130 };
/** 골목 마을 쪽 문 자리(아랫골목 오른쪽 끝)와 나가면 서는 자리 */
export const COSMOS_DOOR: Spot = { x: 5190, y: 2480 };
export const COSMOS_OUTSIDE: Spot = { x: 5010, y: 2480 };
export const COSMOS_DOOR_BAND: Rect = { left: 5140, right: 5280, top: 2380, bottom: 2580 };
export const COSMOS_EXIT_BAND: Rect = { left: 500, right: 740, top: 2060, bottom: 2170 };
export const nearCosmosDoor = (p: Spot) => inBand(p, COSMOS_DOOR_BAND) || Math.hypot(p.x - COSMOS_DOOR.x, p.y - COSMOS_DOOR.y) < 80;
export const nearCosmosExit = (p: Spot) => inBand(p, COSMOS_EXIT_BAND);

export interface CosmosZone extends Rect { id: string; name: string; icon: string }
export const COSMOS_ZONES: CosmosZone[] = [
  { id: 'obs', name: '별 지도 관측소', icon: '🔭', left: 230, right: 1700, top: 1020, bottom: 1450 },
  { id: 'ctrl', name: '관제실', icon: '🛰️', left: 1700, right: 3700, top: 1020, bottom: 1450 },
  { id: 'ailab', name: 'AI 연구실', icon: '🧠', left: 3700, right: 5170, top: 1020, bottom: 1450 },
  { id: 'gate', name: '도착 게이트', icon: '🚪', left: 230, right: 1700, top: 1450, bottom: 2360 },
  { id: 'plaza', name: '무중력 광장', icon: '🪐', left: 1700, right: 3700, top: 1450, bottom: 2360 },
  { id: 'dock', name: '출항장', icon: '🚀', left: 3700, right: 5170, top: 1450, bottom: 2360 },
  { id: 'green', name: '온실과 식당', icon: '🌱', left: 230, right: 1900, top: 2360, bottom: 3301 },
  { id: 'garage', name: '로봇 정비소', icon: '🔧', left: 1900, right: 3500, top: 2360, bottom: 3301 },
  { id: 'comm', name: '통신실', icon: '📡', left: 3500, right: 5171, top: 2360, bottom: 3301 },
];
export const cosmosZoneOf = (p: Spot): CosmosZone | null => COSMOS_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;

/** 갈 곳의 이름표(문 앞 자리). 기능은 하나씩 연다 */
export const COSMOS_SPOTS: (Spot & { id: string; label: string })[] = [
  { id: 'obs', x: 900, y: 1040, label: '🔭 별 지도 관측소' }, { id: 'ctrl', x: 2700, y: 1040, label: '🛰️ 관제실' }, { id: 'ailab', x: 4500, y: 1040, label: '🧠 AI 연구실' },
  { id: 'dock', x: 4620, y: 2170, label: '🚀 출항장' }, { id: 'green', x: 720, y: 2990, label: '🌱 온실' }, { id: 'cafe', x: 1440, y: 2990, label: '🍽️ 식당' },
  { id: 'garage', x: 2700, y: 3010, label: '🔧 로봇 정비소' }, { id: 'comm', x: 4100, y: 2990, label: '📡 통신실' }, { id: 'worm', x: 4830, y: 2990, label: '🌀 웜홀' },
];
/** 문과 시설 가까이에서는 빨리 멈춰서 자리를 맞추기 쉽다 */
export const nearCosmosStop = (p: Spot) => nearCosmosExit(p) || COSMOS_SPOTS.some((s) => Math.hypot(p.x - s.x, p.y - s.y) < 110);

export const COSMOS_FILES = ['cs-obs', 'cs-ctrl', 'cs-ailab', 'cs-gate', 'cs-dock', 'cs-green', 'cs-cafe', 'cs-garage', 'cs-comm', 'cs-worm',
  'cs-bench', 'cs-lamp', 'cs-planter', 'cs-crate', 'cs-table', 'cs-stool', 'cs-hoop', 'cs-hoop2', 'cs-chair', 'cs-kiosk'] as const;
export const cosmosArt = (): Record<string, string> => ({ csground: '/space/cosmos/ground.webp', ...Object.fromEntries(COSMOS_FILES.map((n) => [n, `/space/cosmos/${n}.webp`])) });

/** 갑판의 둥근 모서리: 네 귀퉁이는 반지름만큼 잘라 낸다(바닥 그림과 같은 값) */
export const COSMOS_ROUND = 420;
const onDeck = (p: Spot) => {
  const a = COSMOS_AREA, r = COSMOS_ROUND, cy = a.bottom - r;
  if (p.y <= cy) return true;
  const cx = p.x < a.left + r ? a.left + r : p.x > a.right - r ? a.right - r : p.x;
  return Math.hypot(p.x - cx, p.y - cy) <= r;
};

const pair = (kind: Kind, x: number, y: number): { kind: Kind; x: number; y: number }[] => [{ kind, x: 2700 - x, y }, { kind, x: 2700 + x, y }];
const tableAt = (x: number, y: number): { kind: Kind; x: number; y: number }[] => [{ kind: 'cs-stool', x: x - 125, y }, { kind: 'cs-table', x, y }, { kind: 'cs-stool', x: x + 125, y }];
const PLACED: { kind: Kind; x: number; y: number }[] = [
  { kind: 'cs-obs', x: 900, y: 1000 }, { kind: 'cs-ctrl', x: 2700, y: 1000 }, { kind: 'cs-ailab', x: 4500, y: 1000 },
  { kind: 'cs-gate', x: 620, y: 2050 }, { kind: 'cs-dock', x: 4620, y: 2130 },
  { kind: 'cs-green', x: 720, y: 2950 }, { kind: 'cs-cafe', x: 1440, y: 2950 }, { kind: 'cs-garage', x: 2700, y: 2970 }, { kind: 'cs-comm', x: 4100, y: 2950 }, { kind: 'cs-worm', x: 4830, y: 2950 },
  // 위쪽 줄 사이: 화분과 등, 벤치
  { kind: 'cs-planter', x: 1480, y: 1000 }, { kind: 'cs-bench', x: 1690, y: 1000 }, { kind: 'cs-lamp', x: 1870, y: 1000 }, { kind: 'cs-planter', x: 2030, y: 1000 },
  { kind: 'cs-planter', x: 3390, y: 1000 }, { kind: 'cs-lamp', x: 3560, y: 1000 }, { kind: 'cs-bench', x: 3760, y: 1000 }, { kind: 'cs-planter', x: 3980, y: 1000 },
  { kind: 'cs-chair', x: 400, y: 1010 }, { kind: 'cs-chair', x: 1300, y: 1010 }, { kind: 'cs-lamp', x: 5080, y: 1000 }, { kind: 'cs-crate', x: 4960, y: 1000 },
  // 무중력 광장 둘레
  ...pair('cs-bench', 330, 1530), ...pair('cs-bench', 760, 1640), ...pair('cs-bench', 800, 2310), ...pair('cs-bench', 330, 2430),
  ...pair('cs-lamp', 560, 1550), ...pair('cs-lamp', 570, 2390), ...pair('cs-planter', 930, 1960),
  ...pair('cs-hoop', 300, 1800), { kind: 'cs-hoop2', x: 2700, y: 1760 },
  { kind: 'cs-kiosk', x: 1180, y: 1960 },
  // 출항장 대기석
  { kind: 'cs-bench', x: 4180, y: 2270 }, { kind: 'cs-bench', x: 4440, y: 2330 }, { kind: 'cs-bench', x: 4800, y: 2330 }, { kind: 'cs-crate', x: 5080, y: 2180 }, { kind: 'cs-lamp', x: 4150, y: 1990 },
  // 식당 탁자
  ...tableAt(1240, 3110), ...tableAt(1640, 3110), ...tableAt(1240, 3260), ...tableAt(1640, 3260),
  // 아래쪽 가장자리
  { kind: 'cs-crate', x: 2160, y: 2970 }, { kind: 'cs-crate', x: 3240, y: 2970 }, { kind: 'cs-planter', x: 3560, y: 2950 }, { kind: 'cs-lamp', x: 3420, y: 2960 },
  { kind: 'cs-bench', x: 2380, y: 3270 }, { kind: 'cs-bench', x: 3020, y: 3270 }, { kind: 'cs-bench', x: 3520, y: 3270 }, { kind: 'cs-bench', x: 4400, y: 3270 },
  { kind: 'cs-chair', x: 3860, y: 3250 }, { kind: 'cs-chair', x: 4060, y: 3250 },
];
export const COSMOS: GameMap = buildMap(PLACED, COSMOS_AREA, { floor: onDeck });
