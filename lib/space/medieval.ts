// 중세 왕국 존(GAME-81, 2026-12-03 사용자 「아래쪽으로 쭉 내려가면 야외 스타일 중세 왕국」「왕국은 성을 포함한 다양한 건물」).
// 빈 바닥 그림(mground, 길·광장만 그린 풀밭) 위에 건물·소품·좌석을 놓는다. 크기는 오피스와 같은 5400×3600(「존은 전부 메인존 기준으로」).
// 좌석은 앉기 그림에 맞춘 앞을 보는 부품만 쓴다(seatmock.py로 확인). 서버(chat-server/space.mjs)와 같은 값은 시험으로 맞춘다.
import { at, buildMap, inBand, type GameMap, type Kind, type Rect, type Spot } from './world.ts';

export const MEDIEVAL_WORLD = { width: 5400, height: 3600 };
export const MEDIEVAL_AREA: Rect = { left: 120, right: 5280, top: 420, bottom: 3500 };
/** 들어오면 서는 곳(위쪽 성벽 문 안쪽 큰길)과 나가는 곳(성벽 문) */
export const MEDIEVAL_START: Spot = { x: 2700, y: 620 };
export const MEDIEVAL_EXIT: Spot = { x: 2700, y: 450 };
/** 마을로 나가면 서는 곳(마을 아래 가운데 돌 아치 앞) */
export const MEDIEVAL_OUTSIDE: Spot = { x: 2674, y: 3360 };
export const MEDIEVAL_NEAR = 80;
/** 나가는 선: 위쪽 성벽 문(돌기둥 사이 큰길) 폭만(2026-12-17 사용자 「중세왕국도 마을 이동할때 문으로만 나가지는게 아니라 판정이 이상하네」, 그 전엔 맨 위 줄 전체라 풀밭 끝에서도 나가졌다). 서버와 같은 값 */
export const MEDIEVAL_EXIT_BAND: Rect = { left: 2520, right: 2880, top: 0, bottom: 470 };
export const nearExit = (p: Spot) => inBand(p, MEDIEVAL_EXIT_BAND) || Math.hypot(p.x - MEDIEVAL_EXIT.x, p.y - MEDIEVAL_EXIT.y) < MEDIEVAL_NEAR;

/** 도서관 책상 하나 = 높은 의자 둘(뒤) + 책상(앞) */
const desks = (...spots: [number, number][]) => [...at('mchair', ...spots.flatMap(([x, y]): [number, number][] => [[x - 54, y - 62], [x + 54, y - 62]])), ...at('mdesk', ...spots)];
/** 주점 둥근 탁자 하나 = 양옆 의자 + 탁자 */
const tables = (...spots: [number, number][]) => [...at('mstool', ...spots.flatMap(([x, y]): [number, number][] => [[x - 82, y - 8], [x + 82, y - 8]])), ...at('mtable', ...spots)];

const PLACED: { kind: Kind; x: number; y: number }[] = [
  // 성문 큰길 · 분수 광장
  ...at('mlantern', [2460, 820], [2940, 820], [2460, 2150], [2940, 2150]),
  ...at('banner', [2420, 560], [2980, 560]),
  ...at('dfountain', [2690, 1500]),
  ...at('mbench', [2100, 1050], [3280, 1050], [2100, 1720], [3280, 1720]),
  ...at('flowerbox', [2280, 1300], [3100, 1300]),
  // 왕립 도서관(왼쪽): 정자 + 책상 여섯(12자리)
  ...at('mlibrary', [1030, 1150]),
  ...desks([560, 1380], [1030, 1380], [1500, 1380], [560, 1620], [1030, 1620], [1500, 1620]),
  ...at('mlantern', [430, 1180], [1630, 1180]),
  // 훈련장(오른쪽 위 흙마당): 인형 · 과녁 · 무기 거치대 · 통나무 벤치
  ...at('rack', [4200, 660]), ...at('target', [3720, 680], [4680, 680]),
  ...at('dummy', [3760, 930], [4200, 930], [4640, 930]),
  ...at('lbench', [3800, 1160], [4250, 1160], [4700, 1160]),
  // 시장 · 경마장(오른쪽 아래): 가게 · 드래곤 경마장(GAME-202, 2026-12-16 사용자 「오른쪽 건물없애고 드래곤 경마장」, 주점 자리) · 둥근 탁자 여섯(12자리)
  ...at('stall', [3850, 1760]), ...at('racecourse', [4650, 1840]), ...at('barrels', [5070, 1880]), // 술통은 경마장 오른쪽(4200에 두니 까망 연금술사 {4150,1800}를 덮었다. 2026-12-16 사용자 「애는 어쩌다 매장당한거임」)
  ...tables([3800, 2080], [4250, 2080], [4700, 2080], [3800, 2300], [4250, 2300], [4700, 2300]),
  // 성 · 왕좌의 뜰(아래 가운데): 성 앞 왕좌 + 돌 벤치
  ...at('castle', [2700, 2640]),
  ...at('banner', [2180, 2700], [3220, 2700]),
  ...at('throne', [2700, 2920]),
  ...at('sbench', [1700, 3050], [3700, 3050], [1700, 3320], [3700, 3320]),
  ...at('mlantern', [2300, 3000], [3100, 3000]),
  // 용 둥지(오른쪽 아래 풀밭) · 오두막 · 풍차
  ...at('nest', [4720, 3350]),
  ...at('cottage', [360, 2300], [5060, 2700], [1605, 2155]), ...at('windmill', [600, 3260]),
  ...at('flowerbox', [4400, 3150], [900, 2420]),
  // 나무(마을 나무를 같이 쓴다)
  ...at('tree', [300, 700], [1900, 760], [3450, 820], [5150, 800], [5150, 1500], [200, 1790], [2090, 2100], [3550, 2600], [1300, 3350], [4150, 3420]),
  ...at('poplar', [2000, 520], [3400, 520], [1800, 1250], [3480, 1450], [180, 2800], [5230, 3250]),
];

export const MEDIEVAL: GameMap = buildMap(PLACED, MEDIEVAL_AREA);

/** 구역 이름(위치 표시 · 미니맵). 야외라 대화는 왕국 전체에 들린다 */
export interface MZone extends Rect { id: string; name: string }
export const MEDIEVAL_ZONES: MZone[] = [
  { id: 'library', name: '왕립 도서관', left: 300, right: 1760, top: 300, bottom: 1760 },
  { id: 'plaza', name: '분수 광장', left: 1850, right: 3500, top: 420, bottom: 2000 },
  { id: 'training', name: '훈련장', left: 3500, right: 5000, top: 420, bottom: 1300 },
  { id: 'market', name: '시장과 경마장', left: 3500, right: 5100, top: 1300, bottom: 2420 },
  { id: 'nest', name: '용 둥지', left: 4300, right: 5280, top: 2900, bottom: 3500 },
  { id: 'throne', name: '왕좌의 뜰', left: 1000, right: 4300, top: 2420, bottom: 3500 },
];
export const mzoneOf = (p: Spot): MZone | null => MEDIEVAL_ZONES.find((z) => p.x >= z.left && p.x < z.right && p.y >= z.top && p.y < z.bottom) ?? null;
/** 왕좌 자리(공지 기능은 나중에). 앉으면 「왕좌」로 보인다 */
export const MEDIEVAL_THRONE: Spot = { x: 2700, y: 2922 };
export const atThrone = (p: Spot) => Math.hypot(p.x - MEDIEVAL_THRONE.x, p.y - MEDIEVAL_THRONE.y) < 12;
