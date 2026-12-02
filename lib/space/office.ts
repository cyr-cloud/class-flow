// 오피스 사무실 안 (GAME-73, 2026-12-02 사용자 요청 「진짜 한국 사무실같이」).
// 빈 방 그림(officeroom) 위에 부품을 놓는다. 책상은 모두 앞(아래)을 봐서 지금 앉기 그림이 그대로 맞는다.
// 2026-12-02 「메인존만큼 키워줘」「6명 × 10팀 이상」: 방을 마을과 같은 4200×2800으로 키우고 6자리 팀 11개를 둔다.
// 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { at, buildMap, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

/** 방 그림(1536×1024)을 마을 크기로 늘려 그린다. 그림에서 잰 값(옛 3072 기준)은 K배 */
export const OFFICE_WORLD = { width: 4200, height: 2800 };
const K = 4200 / 3072;
const k = (v: number) => Math.round(v * K);
const kr = (left: number, right: number, top: number, bottom: number): Rect => ({ left: k(left), right: k(right), top: k(top), bottom: k(bottom) });
export const OFFICE_AREA: Rect = { left: 96, right: 4088, top: 807, bottom: 2714 };
/** 들어오면 서는 곳(출입 게이트 안쪽)과 나가는 문(왼쪽 아래 입구) */
export const OFFICE_START: Spot = { x: 643, y: 2379 };
export const OFFICE_EXIT: Spot = { x: 636, y: 2680 };
/** 마을로 나가면 서는 곳(오피스 건물 문 앞) */
export const OFFICE_OUTSIDE: Spot = { x: 2100, y: 730 };

/** 왼쪽 벽은 비스듬하다(그림 기준 (230,275)→(35,550)) */
const floor = (p: Spot) => { const x = p.x / K, y = p.y / K; return y >= 1100 || x >= 460 - ((y - 550) * 390) / 550 + 20; };
/** 회의실 유리벽(앞벽 가운데에 문), 왼쪽 짧은 칸막이, 게이트 기둥 */
const WALLS: Rect[] = [
  kr(2385, 2440, 540, 965), kr(2385, 2505, 935, 968), kr(2710, 3010, 935, 968), kr(2290, 2330, 540, 628),
  kr(355, 400, 1850, 1880), kr(540, 585, 1850, 1880),
];

/** 팀 자리 하나 = 모니터 책상 셋(6자리) + 의자 여섯 + 뒤 파티션 둘. cx는 가운데, y는 책상 앞선 */
const pod = (cx: number, y: number) => [
  ...at('partition', [cx - 225, y - 200], [cx + 225, y - 200]),
  ...[-305, 0, 305].flatMap((d) => [...at('ochair', [cx + d - 56, y - 38], [cx + d + 56, y - 38]), ...at('odesk2', [cx + d, y])]),
];
/** 팀 자리 줄과 칸. 왼쪽 맨 아래 칸은 출입 게이트 자리라 비운다 → 11팀 × 6자리 */
const COLS = [850, 1810, 2770];
const ROWS = [1300, 1680, 2060, 2440];
const PODS: Spot[] = ROWS.flatMap((y, r) => COLS.flatMap((x, c) => (r === 3 && c === 0 ? [] : [{ x, y }])));

const PLACED: { kind: Kind; x: number; y: number }[] = [
  // 창가: 탕비실 · 복합기 · 책장 · 사장님 자리 · 화이트보드 · 사물함
  ...at('pantry', [820, 905]), ...at('printer', [1110, 900]), ...at('cabinet', [1250, 905], [1370, 905]),
  ...at('planter', [1520, 890]),
  ...at('ochair', [1800, 862]), ...at('bossdesk', [1800, 905]),
  ...at('planter', [2060, 890]), ...at('wboard', [2250, 905]), ...at('lockers', [2560, 905]),
  ...at('cabinet', [2790, 905], [2910, 905]), ...at('planter', [3060, 890]),
  // 회의실: 벽 TV + 탁자(세 명이 뒤에 앉아 앞을 본다) + 화이트보드
  ...at('tv', [3719, 745]), ...at('ochair', [3609, 1062], [3719, 1062], [3829, 1062]), ...at('meettable', [3719, 1096]),
  ...at('wboard', [4000, 960]), ...at('planter', [3420, 900]),
  // 팀 자리 11개
  ...PODS.flatMap((p) => pod(p.x, p.y)),
  // 라운지: 소파 넷 + 소파 앞 커피 테이블
  ...at('sofa', [3560, 1680], [3900, 1680], [3560, 2200], [3900, 2200]),
  ...at('ctable', [3560, 1800], [3900, 1800], [3560, 2320], [3900, 2320]),
  ...at('planter', [3380, 1560], [4040, 1560], [3380, 2560], [4040, 2560]), ...at('cabinet', [4040, 2080]),
  // 출입 게이트(사원증)
  ...at('gate', [643, 2570]), ...at('planter', [300, 2660], [985, 2660]),
];

export const OFFICE: GameMap = buildMap(PLACED, OFFICE_AREA, { blocks: WALLS, floor });
export const OFFICE_NEAR = 80;

/** 팀플 구역(2026-12-02 사용자 요청): 같은 구역 안에 있는 사람끼리만 말이 보인다. 구역 밖(복도)은 복도끼리 */
export interface Zone extends Rect { id: string; name: string }
export const OFFICE_ZONES: Zone[] = [{ id: 'meet', name: '회의실', left: 3336, right: 4115, top: 760, bottom: 1278 }, { id: 'team1', name: '1팀', left: 370, right: 1330, top: 980, bottom: 1360 }, { id: 'team2', name: '2팀', left: 1330, right: 2290, top: 980, bottom: 1360 }, { id: 'team3', name: '3팀', left: 2290, right: 3250, top: 980, bottom: 1360 }, { id: 'team4', name: '4팀', left: 370, right: 1330, top: 1360, bottom: 1740 }, { id: 'team5', name: '5팀', left: 1330, right: 2290, top: 1360, bottom: 1740 }, { id: 'team6', name: '6팀', left: 2290, right: 3250, top: 1360, bottom: 1740 }, { id: 'team7', name: '7팀', left: 370, right: 1330, top: 1740, bottom: 2120 }, { id: 'team8', name: '8팀', left: 1330, right: 2290, top: 1740, bottom: 2120 }, { id: 'team9', name: '9팀', left: 2290, right: 3250, top: 1740, bottom: 2120 }, { id: 'team10', name: '10팀', left: 1330, right: 2290, top: 2120, bottom: 2500 }, { id: 'team11', name: '11팀', left: 2290, right: 3250, top: 2120, bottom: 2500 }, { id: 'lounge', name: '라운지', left: 3300, right: 4100, top: 1400, bottom: 2714 }];
export const zoneOf = (p: Spot): Zone | null => OFFICE_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;
export const nearExit = (p: Spot) => Math.hypot(p.x - OFFICE_EXIT.x, p.y - OFFICE_EXIT.y) < OFFICE_NEAR;

/** 바닥 러그(팀 자리 밑 · 라운지 · 회의실). 부품보다 먼저 깔린다 */
export const OFFICE_RUGS: Rect[] = [
  ...PODS.map((p) => ({ left: p.x - 470, right: p.x + 470, top: p.y - 215, bottom: p.y + 30 })),
  { left: 3400, right: 4060, top: 1590, bottom: 1860 }, { left: 3400, right: 4060, top: 2110, bottom: 2380 },
  { left: 3480, right: 3960, top: 1000, bottom: 1140 },
];
/** 천장 조명이 바닥에 비치는 자리(팀 자리마다 하나 + 라운지 · 회의실) */
export const OFFICE_LIGHTS: Spot[] = [...PODS.map((p) => ({ x: p.x, y: p.y - 90 })), { x: 3730, y: 1750 }, { x: 3730, y: 2270 }, { x: 3719, y: 1050 }];

/** 창 세 칸(블라인드 사이 유리). 시간대에 따라 창밖만 색을 덧칠한다(밤에는 바깥만 어둡게) */
export const OFFICE_WINDOWS: Rect[] = [kr(700, 1120, 176, 420), kr(1336, 1640, 176, 420), kr(1832, 2064, 176, 420)];
/** 벽시계 가운데. 그림의 바늘은 지우고 한국 시간으로 도는 바늘을 얹는다 */
export const OFFICE_CLOCK: Spot & { r: number } = { x: k(309), y: k(354), r: k(66) };
