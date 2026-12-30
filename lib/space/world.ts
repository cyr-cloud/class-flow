// 같이 공부하기 마을 지도 (GAME-31). 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.

export const WORLD = { width: 4200, height: 2800 };
export const AREA = { left: 70, right: 4130, top: 150, bottom: 2740 };
export const START = { x: 2100, y: 1640 };
export const SPEED = 300;
/** Shift를 누르고 움직일 때 */
export const RUN = 510;
/** 다 자란 드래곤을 타면 조금 빨라진다(2026-12-04 「펫 탔을때 이동속도 조금 빨라지도록」). 마을 서버가 받는 한도(RUN×1.3) 안 */
export const RIDE_BOOST = 1.2;
export const MAX_TEXT = 100;
export const QUIET = [{ left: 250, right: 1350, top: 150, bottom: 1120 }, { left: 2850, right: 3950, top: 150, bottom: 1120 }];
export const TOPICS = ['코딩', '강의 듣기', '자격증', '과제', '독서', '외국어', '업무', '기타'];
export const REACTIONS = ['👏', '❤️', '😂', '👍', '🔥'];

export interface Spot { x: number; y: number }
export interface Rect { left: number; right: number; top: number; bottom: number }
export const isQuiet = (p: Spot) => QUIET.some((q) => inside(p, q));
const inside = (p: Spot, r: Rect) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;

/** 지금 있는 곳 이름 */
export const PLACES: (Rect & { name: string })[] = [
  { name: '강의 도서관', ...QUIET[0] },
  { name: '집중 자습관', ...QUIET[1] },
  { name: '오피스', left: 1600, right: 2600, top: 150, bottom: 640 },
  { name: '라이브 강의실', left: 200, right: 1400, top: 1680, bottom: 2800 },
  { name: '발표 무대', left: 2800, right: 4000, top: 1680, bottom: 2800 },
  { name: '연못 정원', left: 1500, right: 2700, top: 2080, bottom: 2800 },
  { name: '중앙 광장', left: 1400, right: 2800, top: 900, bottom: 2080 },
];
export const placeOf = (p: Spot) => PLACES.find((r) => inside(p, r))?.name ?? '산책길';

/** 바닥 */
export const GROUND: (Rect & { kind: 'stone' | 'deck' | 'water' })[] = [
  { kind: 'stone', left: 1480, right: 2720, top: 980, bottom: 1960 },
  { kind: 'stone', left: 280, right: 1320, top: 480, bottom: 1080 },
  { kind: 'stone', left: 2880, right: 3920, top: 480, bottom: 1080 },
  { kind: 'deck', left: 260, right: 1340, top: 1980, bottom: 2600 },
  { kind: 'deck', left: 2860, right: 3940, top: 1960, bottom: 2640 },
  // 길
  { kind: 'stone', left: 1960, right: 2240, top: 300, bottom: 1080 },
  { kind: 'stone', left: 1960, right: 2240, top: 1860, bottom: 2660 },
  { kind: 'stone', left: 1220, right: 2980, top: 620, bottom: 840 },
  { kind: 'stone', left: 720, right: 940, top: 980, bottom: 2060 },
  { kind: 'stone', left: 3260, right: 3480, top: 980, bottom: 2060 },
  { kind: 'stone', left: 840, right: 1580, top: 1360, bottom: 1580 },
  { kind: 'stone', left: 2620, right: 3360, top: 1360, bottom: 1580 },
  // 크리에이터 스튜디오 가는 길(GAME-241, 2026-12-21 사용자 「좀더 넓혀서」): 동쪽 길을 마을 오른쪽 끝 아치까지 잇는다
  { kind: 'stone', left: 3360, right: 4200, top: 1360, bottom: 1580 },
  { kind: 'stone', left: 3720, right: 4200, top: 1290, bottom: 1650 }, // 아치 앞 작은 마당(넓게)
  { kind: 'stone', left: 1240, right: 2960, top: 2200, bottom: 2400 },
];

/** 부품 크기(가로, 세로)와 막히는 밑동(가로, 세로). 밑동이 없으면 지나갈 수 있다.
 * 벤치·카페 의자도 막는다(2026-12-02 회원 신고 「의자가 뚫려요」). 책상 의자는 책상 밑동 안에 있어 이미 막힌다 */
const KINDS = {
  library: [620, 558, 560, 120], office: [600, 611, 540, 120], cafe: [560, 538, 520, 110], liveroom: [560, 563, 520, 110], hall: [620, 621, 540, 130], stage: [640, 622, 600, 120],
  tree: [250, 279, 70, 40], poplar: [130, 277, 46, 34], hedge: [230, 101, 220, 40], flowers: [150, 117, 140, 50],
  lamp: [60, 222, 34, 22], bench: [150, 110, 124, 26], table2: [120, 133, 90, 40], kiosk: [230, 216, 220, 60],
  fountain: [330, 341, 310, 150], pond: [420, 329, 400, 260], board: [260, 252, 240, 36], arch: [300, 304, 0, 0],
  xmastree: [560, 822, 330, 110], snowman: [140, 200, 100, 40], gifts: [170, 139, 150, 50], xmaslamp: [78, 300, 34, 22],
  mailbox: [92, 148, 56, 24],
  // 1월 새해 장식(GAME-337): 청사초롱 가로등, 붉은 양 동상, 복주머니 나무, 복주머니 더미, 동백 꽃밭, 떡국 가게
  janlamp: [205, 260, 34, 22], janstatue: [210, 233, 180, 60], jantree: [230, 249, 110, 40], jangifts: [180, 166, 160, 46], janflowers: [165, 155, 140, 50], janstand: [290, 273, 250, 60],
  // 마을 사진관(GAME-93): 지붕 달린 사진 게시판
  gallery: [200, 206, 180, 30],
  // 오늘의 의뢰판(2026-12-06 사용자 「사진 게시판처럼 맨 오른쪽 건물 하나를 교체해」): 판타지 길드 의뢰판과 같은 그림, 가판대 자리에 맞춘 크기
  questboard: [260, 217, 240, 40],
  // 오피스 안(GAME-73): 책상은 모두 앞을 본다. 사람은 의자(뒤)와 책상(앞) 사이에 앉는다
  odesk: [300, 119, 280, 96], ochair: [88, 128, 0, 0], bossdesk: [240, 147, 230, 90], pantry: [400, 202, 400, 50], meettable: [380, 128, 360, 90],
  // 넓힌 오피스(2026-12-02 「6명 × 10팀 이상」): 모니터 두 대 책상 · 팀 뒤 파티션 · 커피 테이블 · 화이트보드 · 책장
  odesk2: [300, 133, 280, 96], partition: [450, 110, 440, 22], ctable: [190, 106, 180, 44], wboard: [200, 182, 170, 30], roulette: [190, 222, 170, 30], cabinet: [110, 201, 104, 34],
  tv: [300, 196, 0, 0], gate: [230, 156, 0, 0], printer: [120, 155, 110, 40], lockers: [300, 185, 290, 40], sofa: [260, 149, 250, 50],
  desk2: [300, 103, 280, 96], chair: [84, 128, 0, 0], cafechair: [76, 127, 48, 24], planter: [110, 122, 60, 30], sign: [120, 184, 36, 24], mat: [220, 165, 0, 0],
  // 중세 왕국(GAME-81): 건물 · 소품. 성은 뒤로 돌아 들어가 가려지지 않게 밑동을 깊게 막는다
  castle: [900, 887, 860, 640], mlibrary: [760, 797, 700, 160], tavern: [520, 505, 480, 120], racecourse: [640, 486, 600, 150], nest: [460, 449, 420, 110],
  // 오두막 · 풍차는 분양 집 자리(GAME-211, lib/space/houses.ts). 그림은 등급마다 바뀌고, 막히는 밑동은 가장 작은 1등급 집에 맞춘다
  cottage: [400, 424, 220, 100],
  windmill: [420, 552, 190, 90], stall: [440, 345, 420, 80], marchgate: [440, 381, 0, 0], dfountain: [440, 422, 410, 170],
  dummy: [110, 162, 50, 24], target: [80, 99, 70, 24], rack: [334, 178, 300, 40], mlantern: [100, 192, 30, 20], flowerbox: [180, 130, 170, 40], barrels: [150, 157, 140, 50], banner: [90, 192, 30, 20],
  // 중세 좌석(2026-12-03 앉기 시험 seatmock.py와 같은 크기): 책상은 의자(뒤)와 사람 앞, 탁자는 양옆 의자, 벤치·왕좌는 사람이 앞
  mdesk: [300, 79, 280, 100], mchair: [84, 145, 0, 0], mstool: [76, 127, 48, 24], mtable: [120, 128, 100, 40],
  mbench: [230, 173, 210, 30], sbench: [230, 95, 210, 30], lbench: [230, 97, 210, 30], throne: [150, 204, 130, 40],
  // 판타지 모험대(2026-12-06, generated/characters/fantasy): 건물 · 소품. 입구 나무 아치(treearch)는 지나갈 수 있다
  guild: [820, 680, 760, 180], startower: [780, 700, 720, 160], alchemy: [540, 495, 500, 120], fshop: [440, 331, 420, 80], cliff: [900, 462, 880, 200],
  cave: [600, 395, 560, 120], treearch: [440, 361, 0, 0], fcottage: [400, 330, 220, 100], ghouse: [620, 564, 560, 130], qboard: [360, 300, 340, 40], campfire: [300, 318, 200, 70],
  ftree: [260, 250, 70, 40], bigmush: [200, 205, 60, 30], flantern: [70, 192, 30, 20], ferns: [180, 126, 0, 0], logbridge: [320, 182, 0, 0], stringpole: [190, 226, 30, 20],
  // 판타지 좌석(seatmock.py · 사용자가 후보 seat-pick에서 고른 높이): 책상은 의자(뒤)와 사람 앞, 버섯 의자는 그루터기 탁자 양옆, 벤치·길드장 의자는 사람이 앞
  gtable: [300, 83, 280, 100], sdesk: [300, 97, 280, 100], fchair: [84, 141, 0, 0], mushstool: [76, 68, 48, 24], stump: [110, 76, 90, 40],
  logbench: [230, 143, 210, 30], stbench: [230, 97, 210, 30], owlchair: [150, 183, 130, 40],
  // 크리에이터 스튜디오(GAME-215): 안마당 시안의 부품. 크기는 generated/characters/creator/layout.json과 같다
  'cr-flower': [120, 132, 60, 30], 'cr-easel': [162, 306, 44, 26], 'cr-gallery': [3164, 547, 3101, 70], 'cr-bench': [218, 95, 187, 40], 'cr-plant': [134, 161, 67, 30], 'cr-editdesk': [267, 235, 230, 66], 'cr-lamp': [77, 234, 44, 26], 'cr-cork': [309, 304, 266, 85], 'cr-screen': [605, 457, 520, 128], 'cr-backdrop': [668, 342, 574, 96], 'cr-shelf2': [253, 441, 218, 100], 'cr-camera': [112, 217, 44, 26], 'cr-dchair': [155, 175, 133, 49], 'cr-drawer': [204, 208, 175, 58], 'cr-pddesk': [485, 327, 417, 92], 'cr-white': [288, 213, 248, 60], 'cr-foam': [415, 264, 357, 74], 'cr-softbox': [127, 234, 44, 26], 'cr-cabinet': [176, 219, 151, 61], 'cr-armchair': [197, 200, 169, 56], 'cr-rack': [211, 249, 181, 70], 'cr-vanity': [260, 290, 224, 81], 'cr-mic': [105, 219, 44, 26], 'cr-mixer': [246, 209, 212, 59], 'cr-table': [218, 178, 98, 40], 'cr-mdesk': [366, 252, 315, 71], 'cr-archl': [236, 600, 0, 0], 'cr-stage2': [844, 806, 0, 0] /* 무대 · 입구 · 선반은 2026-12-18 촬영장 느낌으로 다시 그림(사용자 「뭔가 안어울려」), 캐시 때문에 이름에 2 */,
  // 골목 마을(GAME-269): 한옥 기와 가게 · 야시장 노점 · 앉는 가구. 크기는 generated/characters/golmok 시안을 5400 폭으로 옮긴 값, 밑동은 다른 존 건물과 같은 비율
  'gm-bakery': [619, 555, 560, 130], 'gm-cafe': [619, 548, 560, 130], 'gm-flower': [619, 613, 560, 130], 'gm-book': [619, 494, 560, 130], 'gm-food': [619, 540, 560, 130], 'gm-office': [834, 817, 760, 170],
  'gm-garage': [600, 562, 540, 130], 'gm-antique': [600, 557, 540, 130], 'gm-detective': [600, 563, 540, 130], 'gm-puzzle': [600, 564, 540, 130],
  'gm-arch': [553, 464, 0, 0], 'gm-archl': [420, 717, 0, 0], 'gm-clock': [291, 483, 150, 60], 'gm-gacha': [159, 279, 120, 40], 'gm-wall': [1172, 497, 1120, 70], 'gm-cart': [328, 327, 290, 70],
  'gm-lamp': [75, 229, 34, 22], 'gm-tree': [366, 370, 70, 40], 'gm-bigtree': [562, 568, 110, 50], 'gm-blossom': [394, 395, 80, 40], 'gm-planter': [188, 129, 170, 40], 'gm-bike': [206, 147, 180, 30],
  'gm-stall-red': [319, 360, 290, 80], 'gm-stall-yellow': [319, 363, 290, 80], 'gm-stall-green': [319, 360, 290, 80], 'gm-stall-pink': [319, 361, 290, 80], 'gm-stall-blue': [319, 363, 290, 80], 'gm-stall-purple': [319, 361, 290, 80],
  'gm-bench': [216, 148, 187, 36], 'gm-rtable': [141, 164, 100, 40], 'gm-chair': [94, 159, 0, 0], 'gm-stable': [150, 155, 110, 40], 'gm-stool': [84, 105, 48, 24],
  'gm-ltable': [300, 162, 270, 50], 'gm-lbench': [300, 118, 0, 0], 'gm-mat': [234, 139, 0, 0],
} satisfies Record<string, [number, number, number, number]>;
export type Kind = keyof typeof KINDS;
export interface Prop extends Spot { kind: Kind; w: number; h: number; block: Rect | null }

/** 앉아서 집중할 수 있는 부품. 앉는 자리는 부품 기준 */
/** 앉을 자리까지 닿는 거리(기본 110). 2026-12-22 PD 책상 의자는 책상에 막혀 111px 앞에서 멈춰서 앉지 못했다 */
// 2026-12-23 사용자 「이거 왜 나만 앉아지냐」: 170이면 책상 앞에서는 한가운데 좁은 자리에서만 닿았다 → 책상 앞 어디서나 닿게 260
const SEAT_REACH: Partial<Record<Kind, number>> = { 'cr-pddesk': 260 };
const SEATS: Partial<Record<Kind, Spot[]>> = {
  desk2: [{ x: -54, y: -32 }, { x: 54, y: -32 }],
  bench: [{ x: -34, y: 2 }, { x: 34, y: 2 }],
  table2: [{ x: -82, y: -6 }, { x: 82, y: -6 }],
  mat: [{ x: -46, y: -18 }, { x: 46, y: -18 }],
  odesk: [{ x: -54, y: -36 }, { x: 54, y: -36 }],
  odesk2: [{ x: -56, y: -36 }, { x: 56, y: -36 }],
  bossdesk: [{ x: 0, y: -40 }],
  meettable: [{ x: -110, y: -66 }, { x: 0, y: -66 }, { x: 110, y: -66 }],
  sofa: [{ x: -60, y: 2 }, { x: 60, y: 2 }],
  mdesk: [{ x: -54, y: -60 }, { x: 54, y: -60 }],
  mtable: [{ x: -82, y: -6 }, { x: 82, y: -6 }],
  mbench: [{ x: -46, y: 2 }, { x: 46, y: 2 }], sbench: [{ x: -46, y: 2 }, { x: 46, y: 2 }], lbench: [{ x: -46, y: 2 }, { x: 46, y: 2 }],
  throne: [{ x: 0, y: 2 }],
  gtable: [{ x: -54, y: -60 }, { x: 54, y: -60 }], sdesk: [{ x: -54, y: -60 }, { x: 54, y: -60 }],
  stump: [{ x: -82, y: -6 }, { x: 82, y: -6 }],
  logbench: [{ x: -46, y: 2 }, { x: 46, y: 2 }], stbench: [{ x: -46, y: 2 }, { x: 46, y: 2 }], owlchair: [{ x: 0, y: 2 }],
  // 크리에이터 스튜디오(2026-12-22 사용자 「의자에 아직 안앉아져」): 안락의자 · 감독 의자는 사람이 앞, 갤러리 벤치는 둘
  'cr-armchair': [{ x: 0, y: 2 }], 'cr-dchair': [{ x: 0, y: 2 }], 'cr-bench': [{ x: -46, y: 2 }, { x: 46, y: 2 }],
  // PD 책상 뒤 의자(2026-12-22 「이 의자는 왜 못 앉아?」 · 앉은 사람은 ON AIR로 채널 홍보). 합성 시험 seat/pick2.png에서 사용자가 고름: 앞판 36% · 높이 55
  'cr-pddesk': [{ x: 0, y: -130 }],
  // 골목 마을(GAME-269): 공원 벤치 둘, 의자 · 스툴 하나, 긴 의자 셋, 돗자리 둘(바닥)
  'gm-bench': [{ x: -46, y: 2 }, { x: 46, y: 2 }], 'gm-chair': [{ x: 0, y: 2 }], 'gm-stool': [{ x: 0, y: 2 }],
  'gm-lbench': [{ x: -90, y: 2 }, { x: 0, y: 2 }, { x: 90, y: 2 }], 'gm-mat': [{ x: -50, y: -30 }, { x: 50, y: -30 }],
};

export const at = (kind: Kind, ...spots: [number, number][]) => spots.map(([x, y]) => ({ kind, x, y }));
// 의자는 앞을 보고, 사람 뒤에 그려진다. 책상은 사람 앞에 그려져 상반신이 보인다(2026-12-01 사용자 결정 A)
const desks = (...spots: [number, number][]) => [...at('chair', ...spots.flatMap(([x, y]): [number, number][] => [[x - 54, y - 34], [x + 54, y - 34]])), ...at('desk2', ...spots)];
const tables = (...spots: [number, number][]) => [...at('cafechair', ...spots.flatMap(([x, y]): [number, number][] => [[x - 82, y - 8], [x + 82, y - 8]])), ...at('table2', ...spots)];
const row = (kind: Kind, y: number, from: number, to: number, step: number) => {
  const out: { kind: Kind; x: number; y: number }[] = [];
  for (let x = from; x <= to; x += step) out.push({ kind, x, y });
  return out;
};
const col = (kind: Kind, x: number, from: number, to: number, step: number) => {
  const out: { kind: Kind; x: number; y: number }[] = [];
  for (let y = from; y <= to; y += step) out.push({ kind, x, y });
  return out;
};

/** 12월(한국 시간)에는 광장 가운데에 트리가 서고 분수는 정원으로 옮긴다 */
const KST = new Date(Date.now() + 9 * 3600 * 1000);
export const CHRISTMAS = KST.getUTCMonth() === 11;
/** 달마다 바뀌는 마을(GAME-337, 2026-12-30 사용자 「마을은 메인존이니 월마다 좀 업그레이드 해주면 좋겠어 월에 맞게」).
 *  swap: 온 마을의 기본 소품을 그달 것으로 바꾼다. add: 그달에만 놓는 것. 새 달은 여기에 한 줄 더하고 그림을 public/space/month에 넣는다.
 *  건물, 문, 우편함, 게시판 자리는 달마다 같다(길을 외운 사람이 헤매지 않게) */
interface MonthTheme { swap: Partial<Record<Kind, Kind>>; add: { kind: Kind; x: number; y: number }[]; files?: Record<string, string>; size?: Partial<Record<Kind, [number, number, number, number]>> }
const MONTHS: Record<string, () => MonthTheme> = {
  '2026-12': () => ({ swap: { lamp: 'xmaslamp' }, add: [] }),
  // 새해: 분수가 광장 가운데로 돌아오고, 동상과 복주머니 나무가 광장 양쪽에, 떡국 가게가 정원 길에 선다. 정원 가운데는 입점 신청 천막 자리로 비운다
  '2027-01': () => ({ swap: { lamp: 'janlamp', flowers: 'janflowers' }, add: [...at('jantree', [1600, 1735], [2600, 1735]), ...at('jangifts', [1705, 1925], [2495, 1925], [1370, 800]), ...at('janstand', [1530, 830])],
    // 분수는 붉은 양 동상이 선 분수로(2026-12-30 사용자 「분수도 양모양 동상이 있는 분수로 업그레이드좀」). 자리와 하는 일은 그대로라 그림만 바꾼다
    files: { fountain: '/space/month/janfountain.webp' }, size: { fountain: [330, 355, 310, 150] } }),
};
export const monthKey = (d: Date = KST) => d.toISOString().slice(0, 7);
const THEME: MonthTheme = MONTHS[monthKey()]?.() ?? { swap: {}, add: [] };
Object.assign(KINDS, THEME.size);
const center = CHRISTMAS
  ? [...at('xmastree', [2100, 1440]), ...at('fountain', [2100, 2330]), ...at('snowman', [1740, 1560], [2470, 1900]), ...at('gifts', [1960, 1480], [2260, 1490], [3180, 2140])]
  : at('fountain', [2100, 1420]);

const PLACED = [
  // 중앙 광장
  ...center, ...THEME.add,
  ...at('bench', [1780, 1260], [2420, 1260], [1780, 1720], [2420, 1720]),
  ...at('lamp', [1540, 1060], [2660, 1060], [1540, 1920], [2660, 1920]),
  ...at('flowers', [1620, 1480], [2580, 1480]),
  ...at('board', [1700, 1080]), ...at('kiosk', [2480, 1090]),
  // 마을 사진관(GAME-93): 처음엔 광장 게시판 옆(1400,1080) → 2026-12-05 사용자 「왔다갔다 불편해서 여기로 옮겨」로 도서관 오른쪽 책 가판대 앞(1185,610) → 같은 날 가판대·가로등을 치우고 그 자리(1220,500)
  ...at('gallery', [1220, 500]),
  ...at('sign', [2290, 1030]),
  ...at('planter', [1900, 1040], [2310, 1900], [1890, 1900]),
  ...at('arch', [2100, 990], [2100, 2010]),
  // 우편함(GAME-62): 들어오는 자리 바로 왼쪽 아래
  ...at('mailbox', [1905, 1800]),
  // 도서관(조용)
  ...at('library', [800, 500]),
  ...desks([460, 760], [800, 760], [1140, 760], [460, 1000], [800, 1000], [1140, 1000]),
  // 2026-12-05 사용자 「차라리 저 위치에 있는 건물이랑 가로등을 치우는게 낫지않나?」: 오른쪽 책 가판대(1220,500)·가로등(1300,620)을 빼고 그 자리에 마을 사진관
  ...at('lamp', [300, 620]), ...at('kiosk', [380, 500]),
  ...at('tree', [180, 420], [1380, 420]), ...at('planter', [560, 560], [1040, 560]),
  // 자습관(조용)
  ...at('hall', [3400, 520]),
  ...desks([3060, 760], [3400, 800], [3740, 760], [3060, 1000], [3400, 1030], [3740, 1000]),
  // 2026-12-06 사용자 「의뢰판은 메인존에서 하기로 한거아냐?」「사진 게시판처럼 맨 … 건물 하나를 교체해」「저기 말고 왼쪽에 놔줘, 잘보이게 가로등 치우고」:
  // 왼쪽 책 가판대(2980,500) 자리에 오늘의 의뢰판, 그 앞 가로등(2900,620)은 뺀다
  ...at('lamp', [3900, 620]), ...at('tree', [2800, 420], [4000, 420]), ...at('questboard', [2980, 500]), ...at('kiosk', [3820, 500]),
  // 카페
  // 라이브 강의실(옛 카페, 2026-12-02 그림 바꿈)
  ...at('liveroom', [800, 2060]),
  ...tables([440, 2260], [800, 2320], [1160, 2260], [440, 2500], [800, 2540], [1160, 2500]),
  ...at('planter', [310, 2040], [1290, 2040]), ...at('lamp', [290, 2380], [1310, 2380]), ...at('tree', [160, 2040], [1430, 2080]),
  // 발표 무대
  ...at('stage', [3400, 2100]),
  ...at('mat', [3080, 2360], [3400, 2400], [3720, 2360], [3080, 2570], [3400, 2600], [3720, 2570]),
  ...at('lamp', [2890, 2080], [3910, 2080]), ...at('tree', [2780, 2060], [4020, 2060]),
  // 연못 정원
  // 2026-12-03 사용자 「입구가 너무 막혀있는거 같아」: 중세 왕국 문 앞을 비운다. 연못을 양옆으로 50씩 벌리고, 문에 붙어 있던 돗자리 둘을 빼고,
  // 크리스마스 동안 옮겨 온 분수를 문에서 위로 올리고(2540 → 2330), 꽃밭은 분수에 겹치지 않게 바깥으로
  ...at('pond', [1630, 2640], [2570, 2640]),
  ...at('bench', [1680, 2280], [2520, 2280]),
  // 분수 양옆 위 꽃밭 둘은 뺐다(2026-12-07 사용자 「이거 두개 치워줘 걸리적거려」)
  ...at('tree', [1480, 2560], [2740, 2560]), ...at('poplar', [1560, 2180], [2650, 2180]),
  // 오피스(GAME-73, 2026-12-02 사용자 결정 「오피스 건물 세워줘」): 광장 북쪽 아치로 곧장 올라가면 정면
  ...at('office', [2100, 570]),
  // 중세 왕국 문(GAME-81, 2026-12-03 사용자 「아래쪽으로 쭉 내려가면 중세 왕국」): 두 연못 사이 울타리 틈의 돌 아치
  ...at('marchgate', [2080, 2800]),
  // 산책길
  // 동쪽 끝 길을 막던 나무 둘(3760·1420, 3960·1700) · 벤치 · 꽃밭은 스튜디오 문 앞을 비우려고 뺐다(GAME-241 「문 가로막지 않게 치워주고」)
  ...at('tree', [1480, 420], [2640, 380], [1180, 1260], [420, 1420], [3000, 1240], [1200, 1780], [2960, 1800], [240, 1700]),
  ...at('poplar', [1660, 560], [2540, 560], [560, 1240], [3640, 1240], [1100, 1660], [3100, 1680]),
  ...at('bench', [620, 1480], [1700, 900], [2500, 900]),
  ...at('flowers', [1060, 1240], [3140, 1240], [500, 1720]),
  ...at('lamp', [690, 1300], [970, 1700], [3230, 1300], [3510, 1700], [1740, 660], [2460, 660]),
  ...at('sign', [1000, 1340], [3200, 1340]),
  // 울타리
  ...row('hedge', 140, 120, 4100, 226), ...row('hedge', 2790, 120, 1900, 226), ...row('hedge', 2790, 2340, 4120, 226),
  ...col('tree', 40, 420, 2700, 330), ...col('tree', 4165, 420, 2700, 330).filter((t) => t.y < 1250 || t.y > 1900),
  // 크리에이터 스튜디오 문(GAME-241): 광장과 같은 돌 아치. 나무 울타리를 비운 틈, 길 아래 끝에 선다(지나갈 수 있다)
  ...at('arch', [4020, 1580]),
];

export const MAILBOX: Spot = { x: 1905, y: 1800 };
/** 마을 사진관(GAME-93). PLACED와 같은 자리 */
export const GALLERY: Spot = { x: 1220, y: 500 };
/** 오늘의 의뢰판(자습관 왼쪽). 앞에 서면 「📜 오늘의 의뢰 보기」 */
export const QUEST_BOARD: Spot = { x: 2980, y: 500 };
/** 소원 분수 · 오늘의 운세(GAME-98). 크리스마스에는 트리에 자리를 내주고 아래로 옮긴다(PLACED와 같은 자리) */
export const FOUNTAIN: Spot = CHRISTMAS ? { x: 2100, y: 2330 } : { x: 2100, y: 1420 };
/** 건물 문(공간이동, 2026-12-02 사용자 요청 「zep처럼」). 문 앞에 서면 그 건물 창이 열린다 */
export const DOORS = { library: { x: 800, y: 560 }, live: { x: 800, y: 2115 }, office: { x: 2100, y: 625 }, medieval: { x: 2080, y: 2700 }, creator: { x: 4040, y: 1470 } } as const;
export type Door = keyof typeof DOORS;
export const DOOR_NEAR = 80;
/** 걸어 들어가 바로 열리는 거리. 문 바로 앞까지 와야 열린다(2026-12-04 「라이브강의실도 완전 앞이 아닌데도 열려버림」). 80 안에서는 E 안내만 뜬다 */
export const DOOR_ENTER = 40;
/** 크리스마스 선물상자(GAME-65): 트리 밑 선물 두 무더기 */
export const GIFT_BOXES: Spot[] = [{ x: 1960, y: 1480 }, { x: 2260, y: 1490 }];
export const nearGiftBox = (p: Spot) => CHRISTMAS && GIFT_BOXES.some((g) => Math.hypot(p.x - g.x, p.y - g.y) < 130);
export const doorAt = (p: Spot, near: number = DOOR_NEAR): Door | null => (Object.keys(DOORS) as Door[]).find((d) => Math.hypot(p.x - DOORS[d].x, p.y - DOORS[d].y) < near) ?? null;
/** 띠 안인지(경계선을 넘었는지) */
export const inBand = (p: Spot, r: Rect) => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
/** 존으로 넘어가는 경계선(2026-12-07 사용자 「다른존 갈때 특정 존에서만 자동으로 들어가지더라, 그 범위 밑이나 위로는 다 들어가지게」「존을 선 넘으면 입장가능하게」).
 *  작은 원(문 앞 80) 대신 이 선을 넘으면 어디서든 넘어간다: 오피스 건물 앞 폭 전체, 마을 맨 아래 중세 아치 문 폭(2026-12-12 학생 「포탈 영역이 너무 넓다」 → 사용자 「문 너비로 좁혀」, 그 전엔 맨 아래 줄 전체). 서버(chat-server/space.mjs GATE_BANDS)와 같은 값 */
export const VILLAGE_GATES = { office: { left: 1830, right: 2370, top: 0, bottom: 650 }, medieval: { left: 1880, right: 2280, top: 2690, bottom: WORLD.height },
  // 크리에이터 스튜디오(GAME-241): 마을 오른쪽 끝 아치 폭(길 폭보다 조금 넓게)
  creator: { left: 3990, right: WORLD.width, top: 1290, bottom: 1650 } } as const satisfies Partial<Record<Door, Rect>>;
export const gateAt = (p: Spot): Door | null => (Object.keys(VILLAGE_GATES) as (keyof typeof VILLAGE_GATES)[]).find((d) => inBand(p, VILLAGE_GATES[d])) ?? null;

/** 지도 하나(마을·오피스)의 부품·막힌 곳·앉을 자리. 오피스(GAME-73)도 같은 규칙으로 걷고 앉는다 */
export interface GameMap {
  area: Rect; props: Prop[]; seats: Spot[];
  /** 그때그때 바뀌는 막힌 칸(분양 집 밑동은 등급에 따라 넓어진다, GAME-211). 이 지도를 보는 화면이 넣는다 */ setExtraBlocks(rects: Rect[]): void;
  walkable(p: Spot): boolean; /** 물체(바위·건물…) 몸에 겹쳤는가(신수가 통과할 때 반투명, GAME-188) */ solidAt(p: Spot, half?: number): boolean; stepTo(from: Spot, dx: number, dy: number, half?: number): Spot; nearSeat(p: Spot, taken?: Spot[]): Spot | null; chairLift(p: Spot): number | null;
  /** 그때그때 바뀌는 앉을 · 누울 자리(집 안 가구, GAME-212). 이 지도를 보는 화면이 넣는다 */ setExtraSeats(seats: ExtraSeat[]): void;
  /** 누운 자리면 얼굴(턱 기준점)을 둘 곳, 아니면 null */ lieAt(p: Spot): { x: number; y: number } | null;
}
/** 가구가 만드는 자리: lift는 앉는 판 높이(누우면 null), lie는 누웠을 때 턱이 올 곳(GAME-212 침대) */
export interface ExtraSeat { x: number; y: number; lift: number | null; lie?: { x: number; y: number };
  /** 이 칸 안 어디서 앉기를 눌러도 이 자리로 간다(침대: 머리맡 쪽에 서 있어도 눕는다, 2026-12-18) */ area?: { left: number; top: number; right: number; bottom: number } }
/** 앉는 판 높이(px). 없으면 바닥에 앉는다(돗자리) */
const LIFT: Partial<Record<Kind, number>> = { bench: 20, desk2: 25, table2: 22, odesk: 25, odesk2: 25, bossdesk: 25, meettable: 25, sofa: 28,
  // 중세(앉기 시험 값 + 자리가 부품보다 2px 앞이라 2 더함). 등받이 없는 벤치는 앉는 면이 높다(2026-12-03 사용자 「벤치에 너무 낮게 앉아 있다」)
  mdesk: 32, mtable: 34, mbench: 44, sbench: 74, lbench: 72, throne: 32,
  // 판타지(2026-12-06 사용자가 후보 그림에서 고름: 책상 의자는 중세보다 28 높게, 버섯 2번, 통나무 1번, 돌 2번, 부엉이 의자는 더 높게 2번).
  // 중세와 같이 앉기 시험 값 + 자리가 부품보다 2px 앞(벤치), 책상·탁자는 중세가 시험 값에서 옮긴 만큼 같이 옮긴다
  gtable: 60, sdesk: 46, stump: 58, logbench: 72, stbench: 48, owlchair: 48,
  // 크리에이터(앉기 시험 generated/characters/creator/seat-pick.png: 안락의자 62 · 벤치 44 · 감독 의자 58 — 사용자가 58로 고름)
  'cr-armchair': 62, 'cr-bench': 44, 'cr-dchair': 58, 'cr-pddesk': 55,
  // 골목 마을(GAME-269): 처음 값 62는 운영에서 등받이에 앉은 것처럼 높아 보여 46으로 낮춤(2026-12-23, 사용자 확인 필요)
  'gm-bench': 46, 'gm-chair': 50, 'gm-stool': 72, 'gm-lbench': 72 };
export function buildMap(placed: { kind: Kind; x: number; y: number }[], area: Rect, extra: { blocks?: Rect[]; floor?: (p: Spot) => boolean } = {}): GameMap {
  const props: Prop[] = placed.map(({ kind, x, y }) => {
    const [w, h, bw, bh] = KINDS[kind];
    return { kind, x, y, w, h, block: bw ? { left: x - bw / 2, right: x + bw / 2, top: y - bh, bottom: y } : null };
  });
  const seatKinds = props.flatMap((p) => (SEATS[p.kind] ?? []).map((s) => ({ kind: p.kind, x: p.x + s.x, y: p.y + s.y })));
  const seats: Spot[] = seatKinds.map(({ x, y }) => ({ x, y }));
  const fixed = [...props.flatMap((p) => (p.block ? [p.block] : [])), ...(extra.blocks ?? [])];
  let blocks = fixed;
  let extraSeats: ExtraSeat[] = [];
  const extraAt = (p: Spot) => extraSeats.find((s) => Math.abs(s.x - p.x) < 6 && Math.abs(s.y - p.y) < 6);
  /** 발이 닿을 수 있는 자리인가(발 폭을 조금 둔다) */
  const walkable = (p: Spot) => {
    if (p.x < area.left || p.x > area.right || p.y < area.top || p.y > area.bottom) return false;
    if (extra.floor && !extra.floor(p)) return false;
    return !blocks.some((b) => p.x > b.left - 18 && p.x < b.right + 18 && p.y > b.top && p.y < b.bottom + 8);
  };
  return {
    area, props, seats, walkable,
    setExtraBlocks(rects) { blocks = rects.length ? [...fixed, ...rects] : fixed; },
    setExtraSeats(list) { extraSeats = list; },
    lieAt(p) { return extraAt(p)?.lie ?? null; },
    solidAt: (p, half = 0) => blocks.some((b) => p.y > b.top && p.y < b.bottom + 8 && p.x + half > b.left && p.x - half < b.right),
    /** 한 걸음. 막히면 옆으로 미끄러지고, 이미 막힌 자리에 있으면(앉은 자리) 빠져나갈 수 있게 둔다.
     *  half: 몸이 넓을 때(용을 탔을 때) 발 줄 양 끝까지 본다(2026-12-09 사용자 「드래곤을 탔을때 에셋에 닿는 기준이 좀 애매」) */
    stepTo(from, dx, dy, half = 0) {
      const inArea = (p: Spot) => ({ x: Math.max(area.left, Math.min(area.right, p.x)), y: Math.max(area.top, Math.min(area.bottom, p.y)) });
      const fits = (p: Spot) => walkable(p) && (!half || !blocks.some((b) => p.y > b.top && p.y < b.bottom + 8 && p.x + half > b.left && p.x - half < b.right));
      const both = inArea({ x: from.x + dx, y: from.y + dy });
      if (!fits(from) || fits(both)) return both;
      const onlyX = inArea({ x: from.x + dx, y: from.y });
      if (dx && fits(onlyX)) return onlyX;
      const onlyY = inArea({ x: from.x, y: from.y + dy });
      if (dy && fits(onlyY)) return onlyY;
      return from;
    },
    /** 가까운 앉을 자리 */
    nearSeat(p, taken = []) {
      // 침대 칸 안(머리맡 · 옆)에 서 있으면 그 침대 자리. 자리에서 110보다 멀어도 바닥에 앉지 않고 눕는다
      const free = (s: Spot) => !taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < 30);
      const inArea = extraSeats.filter((s) => s.area && p.x >= s.area.left && p.x <= s.area.right && p.y >= s.area.top && p.y <= s.area.bottom && free(s))
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (inArea) return inArea;
      let best: Spot | null = null, far = Infinity;
      for (const s of [...seats, ...extraSeats]) {
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        const kind = seatKinds.find((k) => k.x === s.x && k.y === s.y)?.kind;
        if (d > ((kind && SEAT_REACH[kind]) || 110)) continue;
        if (d < far && !taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < 30)) { best = s; far = d; }
      }
      return best;
    },
    /** 앉은 자리의 높이(px): 의자가 있으면 앉는 판 높이, 돗자리나 자리가 없는 바닥은 null(의자에 앉은 그림을 쓰지 않는다) */
    chairLift(p) {
      const kind = seatKinds.find((s) => Math.abs(s.x - p.x) < 6 && Math.abs(s.y - p.y) < 6)?.kind;
      if (kind) return LIFT[kind] ?? null;
      return extraAt(p)?.lift ?? null;
    },
  };
}

export const VILLAGE: GameMap = buildMap(PLACED.map((p) => ({ ...p, kind: THEME.swap[p.kind] ?? p.kind })), AREA);
export const PROPS = VILLAGE.props;
export const SEAT_SPOTS = VILLAGE.seats;
export const chairLift = VILLAGE.chairLift;
export const walkable = VILLAGE.walkable;
export const stepTo = VILLAGE.stepTo;
export const nearSeat = VILLAGE.nearSeat;
/** 달 장식 그림(public/space/month) */
export const MONTH_FILES: Record<string, string> = { ...Object.fromEntries(['janlamp', 'jantree', 'jangifts', 'janflowers', 'janstand'].map((k) => [k, `/space/month/${k}.webp`])), ...THEME.files };
/** 입점 신청 천막 자리(월~목). 12월에는 정원에 분수가 있어 광장에, 그 뒤로는 분수가 있던 정원 가운데(2026-12-30 사용자 「원래 분수 있던 자리에 월화수목 입점신청 받아」) */
export const APPLY_STAND: Spot = CHRISTMAS ? { x: 2620, y: 1650 } : { x: 2100, y: 2330 };
