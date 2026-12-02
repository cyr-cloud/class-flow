// 오피스 사무실 안 (GAME-73, 2026-12-02 사용자 요청 「진짜 한국 사무실같이」).
// 빈 방 그림(officeroom) 위에 부품을 놓는다. 책상은 모두 앞(아래)을 봐서 지금 앉기 그림이 그대로 맞는다.
// 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { at, buildMap, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

/** 방 그림(1536×1024)을 두 배로 그린다 */
export const OFFICE_WORLD = { width: 3072, height: 2048 };
export const OFFICE_AREA: Rect = { left: 70, right: 2990, top: 590, bottom: 1985 };
/** 들어오면 서는 곳(출입 게이트 안쪽)과 나가는 문(왼쪽 아래 입구) */
export const OFFICE_START: Spot = { x: 470, y: 1740 };
export const OFFICE_EXIT: Spot = { x: 465, y: 1960 };
/** 마을로 나가면 서는 곳(오피스 건물 문 앞) */
export const OFFICE_OUTSIDE: Spot = { x: 2100, y: 730 };

/** 왼쪽 벽은 비스듬하다(그림 기준 (230,275)→(35,550)) */
const floor = (p: Spot) => p.y >= 1100 || p.x >= 460 - ((p.y - 550) * 390) / 550 + 20;
/** 회의실 유리벽(앞벽 가운데에 문), 왼쪽 짧은 칸막이, 게이트 기둥 */
const WALLS: Rect[] = [
  { left: 2385, right: 2440, top: 540, bottom: 965 },
  { left: 2385, right: 2505, top: 935, bottom: 968 },
  { left: 2710, right: 3010, top: 935, bottom: 968 },
  { left: 2290, right: 2330, top: 540, bottom: 628 },
  { left: 355, right: 400, top: 1850, bottom: 1880 },
  { left: 540, right: 585, top: 1850, bottom: 1880 },
];

const row = (y: number, ...xs: number[]) => xs.flatMap((x) => desk(x, y));
/** 2인 책상: 의자 둘(뒤) + 책상(앞) */
const desk = (x: number, y: number) => [...at('ochair', [x - 54, y - 38], [x + 54, y - 38]), ...at('odesk', [x, y])];

const PLACED: { kind: Kind; x: number; y: number }[] = [
  // 창가: 탕비실 · 복합기 · 팀장 자리 · 사물함
  ...at('pantry', [760, 650]), ...at('printer', [1060, 640]), ...at('planter', [1200, 620]),
  ...at('ochair', [1560, 758]), ...at('bossdesk', [1560, 800]),
  ...at('planter', [1900, 620]), ...at('lockers', [2100, 640]),
  // 회의실: 벽 TV + 탁자(세 명이 뒤에 앉아 앞을 본다)
  ...at('tv', [2720, 545]), ...at('ochair', [2610, 806], [2720, 806], [2830, 806]), ...at('meettable', [2720, 840]),
  ...at('planter', [2950, 640]),
  // 줄 책상 세 줄(한 줄에 다섯 개, 모두 앞을 본다)
  ...row(1120, 620, 1000, 1380, 1760, 2140),
  ...row(1420, 620, 1000, 1380, 1760, 2140),
  ...row(1720, 760, 1140, 1520, 1900, 2280),
  // 휴게 소파
  ...at('sofa', [2720, 1300]), ...at('planter', [2520, 1250], [2930, 1250]),
  ...at('sofa', [2720, 1700]), ...at('planter', [2930, 1660]),
  // 출입 게이트(사원증)
  ...at('gate', [470, 1880]), ...at('planter', [220, 1950], [720, 1950]),
];

export const OFFICE: GameMap = buildMap(PLACED, OFFICE_AREA, { blocks: WALLS, floor });
export const OFFICE_NEAR = 80;

/** 팀플 구역(2026-12-02 사용자 요청): 같은 구역 안에 있는 사람끼리만 말이 보인다. 구역 밖(복도)은 복도끼리 */
export interface Zone extends Rect { id: string; name: string }
export const OFFICE_ZONES: Zone[] = [{ id: 'meet', name: '회의실', left: 2440, right: 3010, top: 560, bottom: 935 }, { id: 'team1', name: '1팀', left: 440, right: 2320, top: 960, bottom: 1260 }, { id: 'team2', name: '2팀', left: 440, right: 2320, top: 1260, bottom: 1560 }, { id: 'team3', name: '3팀', left: 580, right: 2460, top: 1560, bottom: 1840 }, { id: 'lounge', name: '라운지', left: 2500, right: 2990, top: 1150, bottom: 1850 }];
export const zoneOf = (p: Spot): Zone | null => OFFICE_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;
export const nearExit = (p: Spot) => Math.hypot(p.x - OFFICE_EXIT.x, p.y - OFFICE_EXIT.y) < OFFICE_NEAR;

/** 창 세 칸(블라인드 사이 유리, 방 그림 두 배 좌표). 시간대에 따라 창밖만 색을 덧칠한다(밤에는 바깥만 어둡게) */
export const OFFICE_WINDOWS: Rect[] = [
  { left: 700, right: 1120, top: 176, bottom: 420 },
  { left: 1336, right: 1640, top: 176, bottom: 420 },
  { left: 1832, right: 2064, top: 176, bottom: 420 },
];
/** 벽시계 가운데. 그림의 바늘은 지우고 한국 시간으로 도는 바늘을 얹는다 */
export const OFFICE_CLOCK: Spot & { r: number } = { x: 309, y: 354, r: 66 };
