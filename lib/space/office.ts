// 오피스 사무실 안 (GAME-73, 2026-12-02 사용자 요청 「진짜 한국 사무실같이」).
// 빈 방 그림(officeroom) 위에 부품을 놓는다. 책상은 모두 앞(아래)을 봐서 지금 앉기 그림이 그대로 맞는다.
// 2026-12-02 「메인존만큼 키워줘」「6명 × 10팀 이상」: 6자리 팀 11개. 「다닥다닥 붙어 있어 이동하기 힘들어」로 5400×3600까지 키워 팀 사이 통로를 넓혔다.
// 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { at, buildMap, inBand, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

/** 방 그림(1536×1024)을 마을 크기로 늘려 그린다. 그림에서 잰 값(옛 3072 기준)은 K배 */
export const OFFICE_WORLD = { width: 5400, height: 3600 };
const K = 5400 / 3072;
const k = (v: number) => Math.round(v * K);
const kr = (left: number, right: number, top: number, bottom: number): Rect => ({ left: k(left), right: k(right), top: k(top), bottom: k(bottom) });
export const OFFICE_AREA: Rect = { left: 123, right: 5256, top: 1037, bottom: 3489 };
/** 들어오면 서는 곳(출입 게이트 안쪽)과 나가는 문(왼쪽 아래 입구) */
export const OFFICE_START: Spot = { x: 826, y: 3059 };
export const OFFICE_EXIT: Spot = { x: 818, y: 3448 };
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
const COLS = [1000, 2250, 3500];
const ROWS = [1500, 1980, 2460, 2940];
const PODS: Spot[] = ROWS.flatMap((y, r) => COLS.flatMap((x, c) => (r === 3 && c === 0 ? [] : [{ x, y }])));

const PLACED: { kind: Kind; x: number; y: number }[] = [
  // 창가: 탕비실 · 복합기 · 책장 · 사장님 자리 · 화이트보드 · 사물함
  ...at('pantry', [1080, 1170]), ...at('printer', [1450, 1165]), ...at('cabinet', [1620, 1170], [1740, 1170]),
  ...at('planter', [1950, 1155]),
  ...at('ochair', [2350, 1127]), ...at('bossdesk', [2350, 1170]),
  ...at('planter', [2700, 1155]), ...at('roulette', [2950, 1170]), ...at('lockers', [3350, 1170]),
  ...at('cabinet', [3640, 1170], [3760, 1170]), ...at('planter', [3980, 1155]),
  // 회의실(2026-12-02 「15명 정도 모일 수 있게」): 벽 TV + 3인 탁자 다섯(2 · 2 · 1줄) = 15자리
  ...at('tv', [4781, 958]),
  ...[[4560, 1250], [5000, 1250], [4560, 1420], [5000, 1420], [4780, 1590]].flatMap(([x, y]) => [...at('ochair', [x - 110, y - 68], [x, y - 68], [x + 110, y - 68]), ...at('meettable', [x, y])]),
  // 팀 자리 11개
  ...PODS.flatMap((p) => pod(p.x, p.y)),
  // 라운지: 소파 넷 + 소파 앞 커피 테이블
  ...at('sofa', [4520, 2150], [4960, 2150], [4520, 2750], [4960, 2750]),
  ...at('ctable', [4520, 2270], [4960, 2270], [4520, 2870], [4960, 2870]),
  ...at('planter', [4320, 2000], [5180, 2000], [4320, 3300], [5180, 3300]), ...at('cabinet', [5200, 2520]),
  // 출입 게이트(사원증)
  ...at('gate', [826, 3305]), ...at('planter', [390, 3420], [1270, 3420]),
];

export const OFFICE: GameMap = buildMap(PLACED, OFFICE_AREA, { blocks: WALLS, floor });
/** 회의실 유리벽을 막힌 벽으로 보이게 덧칠하는 판(2026-12-02 사용자 「옆에도 들어갈 수 있을 것처럼 생김」). 입구는 앞벽 가운데 틈 하나.
 *  왼쪽 벽은 WALLS 첫 칸, 오른쪽은 오피스 끝(OFFICE_AREA.right)이라 실제로도 못 지나간다 */
export const OFFICE_GLASS: (Rect & { side: 'side' | 'front' })[] = [
  { left: 4214, right: 4262, top: 955, bottom: 1692, side: 'side' },
  { left: 5270, right: 5318, top: 955, bottom: 1692, side: 'side' },
  { left: 4214, right: 4428, top: 1650, bottom: 1692, side: 'front' },
  { left: 4748, right: 5318, top: 1650, bottom: 1692, side: 'front' },
];
/** 출입 게이트: 누가 이 안에 들어오면 유리문이 열린다(2026-12-02 사용자 「캐릭터가 앞에 가면 문 열리게」). 가운데 틈은 늘 지나갈 수 있다 */
export const OFFICE_GATE = { x: 826, y: 3305 };
export const nearGate = (p: Spot) => Math.abs(p.x - OFFICE_GATE.x) < 170 && p.y > OFFICE_GATE.y - 200 && p.y < OFFICE_GATE.y + 150;
/** 점심 룰렛(2026-12-03 「보드 대신 룰렛으로」): 화이트보드 자리. 서버 OFFICE_LUNCH·LUNCH_NEAR와 같은 값 */
export const OFFICE_LUNCH = { x: 2950, y: 1170 };
export const nearLunch = (p: Spot) => Math.hypot(p.x - OFFICE_LUNCH.x, p.y - OFFICE_LUNCH.y) < 240;
/** 회의실 입구 매트(앞벽 틈) */
export const OFFICE_MEET_DOOR = { left: 4440, right: 4736, top: 1662, bottom: 1748 };
export const OFFICE_NEAR = 80;

/** 팀플 구역(2026-12-02 사용자 요청): 같은 구역 안에 있는 사람끼리만 말이 보인다. 구역 밖(복도)은 복도끼리.
 * 앉은 자리가 아니라 지금 서 있는 곳으로 정한다. 팀 구역은 팀 자리 둘레 복도의 가운데선까지 넉넉히 잡아 이웃 팀과 맞닿게 한다
 * (2026-12-02 사용자 「좌석에 딱 붙이지 말고 복도 영역까지 널널하게 팀 영역으로」). 첫 줄 위쪽 가구 줄·회의실·라운지·입구는 복도 */
export interface Zone extends Rect { id: string; name: string }
export const OFFICE_ZONES: Zone[] = [{ id: 'meet', name: '회의실', left: 4289, right: 5291, top: 984, bottom: 1644 }, { id: 'team1', name: '1팀', left: 375, right: 1625, top: 1160, bottom: 1600 }, { id: 'team2', name: '2팀', left: 1625, right: 2875, top: 1160, bottom: 1600 }, { id: 'team3', name: '3팀', left: 2875, right: 4125, top: 1160, bottom: 1600 }, { id: 'team4', name: '4팀', left: 375, right: 1625, top: 1600, bottom: 2080 }, { id: 'team5', name: '5팀', left: 1625, right: 2875, top: 1600, bottom: 2080 }, { id: 'team6', name: '6팀', left: 2875, right: 4125, top: 1600, bottom: 2080 }, { id: 'team7', name: '7팀', left: 375, right: 1625, top: 2080, bottom: 2560 }, { id: 'team8', name: '8팀', left: 1625, right: 2875, top: 2080, bottom: 2560 }, { id: 'team9', name: '9팀', left: 2875, right: 4125, top: 2080, bottom: 2560 }, { id: 'team10', name: '10팀', left: 1625, right: 2875, top: 2560, bottom: 3040 }, { id: 'team11', name: '11팀', left: 2875, right: 4125, top: 2560, bottom: 3040 }, { id: 'lounge', name: '라운지', left: 4200, right: 5280, top: 1780, bottom: 3489 }];
export const zoneOf = (p: Spot): Zone | null => OFFICE_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;
/** 대표 자리(사장님 책상 의자). 여기 앉아서 말하면 오피스 전체에 공지된다(2026-12-02 사용자 아이디어). 서버와 같은 값 */
export const OFFICE_BOSS_SEAT: Spot = { x: 2350, y: 1130 };
export const atBossSeat = (p: Spot) => Math.hypot(p.x - OFFICE_BOSS_SEAT.x, p.y - OFFICE_BOSS_SEAT.y) < 12;
/** 나가는 선: 왼쪽 아래 입구 맨 아래 줄 폭 전체(2026-12-07 사용자 「다른존 갈때 특정 존에서만 자동으로 들어가지더라, 그 범위 밑이나 위로는 다 들어가지게」「존을 선 넘으면 입장가능하게」). 서버와 같은 값 */
export const OFFICE_EXIT_BAND: Rect = { left: 300, right: 1400, top: 3420, bottom: OFFICE_WORLD.height };
export const nearExit = (p: Spot) => inBand(p, OFFICE_EXIT_BAND) || Math.hypot(p.x - OFFICE_EXIT.x, p.y - OFFICE_EXIT.y) < OFFICE_NEAR;

/** 바닥 러그(팀 자리 밑 · 라운지 · 회의실). 부품보다 먼저 깔린다 */
export const OFFICE_RUGS: Rect[] = [
  ...PODS.map((p) => ({ left: p.x - 470, right: p.x + 470, top: p.y - 215, bottom: p.y + 30 })),
  { left: 4300, right: 5180, top: 2060, bottom: 2330 }, { left: 4300, right: 5180, top: 2660, bottom: 2930 },
  { left: 4330, right: 5230, top: 1120, bottom: 1620 },
];
/** 천장 조명이 바닥에 비치는 자리(팀 자리마다 하나 + 라운지 · 회의실) */
export const OFFICE_LIGHTS: Spot[] = [...PODS.map((p) => ({ x: p.x, y: p.y - 90 })), { x: 4740, y: 2220 }, { x: 4740, y: 2820 }, { x: 4780, y: 1300 }, { x: 4780, y: 1520 }];

/** 창 세 칸(블라인드 사이 유리). 시간대에 따라 창밖만 색을 덧칠한다(밤에는 바깥만 어둡게) */
export const OFFICE_WINDOWS: Rect[] = [kr(700, 1120, 176, 420), kr(1336, 1640, 176, 420), kr(1832, 2064, 176, 420)];
/** 벽시계 가운데. 그림의 바늘은 지우고 한국 시간으로 도는 바늘을 얹는다 */
export const OFFICE_CLOCK: Spot & { r: number } = { x: k(309), y: k(354), r: k(66) };

/** 팀 자리 모니터 책상(2026-12-07 「컴퓨터쪽에 가까이 가면 e눌러서」 화면 공유) */
export const OFFICE_DESKS: Spot[] = PODS.flatMap((p) => [-305, 0, 305].map((d) => ({ x: p.x + d, y: p.y })));
export const nearDesk = (p: Spot) => OFFICE_DESKS.some((d) => Math.abs(p.x - d.x) < 170 && p.y > d.y - 170 && p.y < d.y + 110);
/** 조별 퀴즈 벽 리더보드 자리(GAME-284, 마을 좌표). 대표 책상(2230~2470) 오른쪽 · 화분(2645~) 위 벽 */
export const TEAM_QUIZ_BOARD_SPOT = { left: 2478, top: 520, width: 380 };
/** 「내 과정」 게시판(GAME-285, 2026-12-24 사용자 「오피스 쪽에 내가 참여하고 있는 과정 목록을 보여주는 게시판」): 오른쪽 책장 위 벽에 건 코르크판.
 *  벽에 걸려 있어 길을 막지 않는다(서버 지도와 상관없음). 조별 퀴즈 리더보드(대표 책상 오른쪽 2478~2858)와 떨어진 자리 */
export const OFFICE_COURSE_BOARD = { x: 3700, y: 940, width: 330, height: 230 };
export const nearCourseBoard = (p: Spot) => Math.abs(p.x - OFFICE_COURSE_BOARD.x) < 230 && p.y < OFFICE_COURSE_BOARD.y + 330;
