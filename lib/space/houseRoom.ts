// 집 안(GAME-212, 2026-12-17 사용자 「안으로 들어갈수있게 해줘야지, 등급 올라갈수록 안에 방이 넓어지도록」).
// 집마다 장소 하나(`house:집 번호`)이고 누구나 들어온다. 방은 바닥 · 벽 무늬를 이어 깔아 등급마다 넓이만 바꾼다(사용자 「바닥·벽 무늬로」「단칸방 → 저택」).
// 자리는 현관 깔개(아래 가운데)를 기준으로 잡아서 등급이 올라 방이 넓어져도 안에 있던 사람 자리가 그대로다.
// 마을 서버(chat-server/space.mjs HOUSE_ROOM)와 같은 값. 서버는 등급을 모르니 가장 넓은 방으로만 막고 벽은 여기서 막는다.
import { buildMap, type GameMap } from './world.ts';
import { HOUSES, type House, type HouseGrade, type HouseStyle } from './houses.ts';

interface Spot { x: number; y: number }
interface Rect { left: number; right: number; top: number; bottom: number }

/** 집 안 장소 이름 */
export type RoomPlace = `house:${string}`;
export const roomPlace = (h: House): RoomPlace => `house:${h.id}`;
/** 집 안 장소면 그 집, 아니면 null */
export const roomHouse = (place: string | undefined): House | null => (place?.startsWith('house:') ? HOUSES.find((h) => h.id === place.slice(6)) ?? null : null);

/** 방이 들어가는 판(가장 넓은 방 + 뒷벽) */
export const ROOM_WORLD = { width: 2400, height: 1800 };
/** 등급별 바닥 넓이(가로 × 세로). 캐릭터 키가 150쯤이라 1등급은 단칸방, 5등급은 화면보다 넓다 */
export const ROOM_SIZES: Record<HouseGrade, { w: number; h: number }> = { 1: { w: 900, h: 600 }, 2: { w: 1200, h: 750 }, 3: { w: 1500, h: 900 }, 4: { w: 1900, h: 1100 }, 5: { w: 2400, h: 1350 } };
/** 뒷벽 높이(벽 그림 높이) · 옆벽과 앞벽 두께 */
export const ROOM_WALL = 260;
export const ROOM_EDGE = 22;
/** 바닥 아래 끝 줄 · 현관(깔개 가운데) · 들어오면 서는 자리 */
const FLOOR_BOTTOM = 1640;
export const ROOM_DOOR: Spot = { x: 1200, y: FLOOR_BOTTOM - 40 };
export const ROOM_START: Spot = { x: 1200, y: 1540 };
/** 그 등급 방의 바닥 칸 */
export const roomFloor = (g: HouseGrade): Rect => { const s = ROOM_SIZES[g]; return { left: ROOM_DOOR.x - s.w / 2, right: ROOM_DOOR.x + s.w / 2, top: FLOOR_BOTTOM - s.h, bottom: FLOOR_BOTTOM }; };
/** 발이 설 수 있는 칸: 옆벽에서 몸 반쯤, 뒷벽 밑동 바로 앞까지 */
export const roomArea = (g: HouseGrade): Rect => { const f = roomFloor(g); return { left: f.left + 34, right: f.right - 34, top: f.top + 18, bottom: f.bottom - 12 }; };
/** 현관 깔개 위인가(나가는 자리) */
export const nearRoomDoor = (p: Spot) => Math.abs(p.x - ROOM_DOOR.x) < 95 && Math.abs(p.y - ROOM_DOOR.y) < 34;

/**
 * 방 나누기(2026-12-21 사용자 「집이 늘어나니 너무 비어보이는데 … 방을 화장실, 거실, 주방 나누도록」 → 질문지 「등급별 방 구조」 「낮은 벽 + 통로」,
 * 다시 「이건 일반적인 방 구조가 아니긴 하다, 진짜 아파트나 구조도 형식 참고해서 만들어줘」).
 * 아파트 평면도처럼: 위(창 쪽)에 거실 · 침실, 아래(현관 쪽)에 화장실 · 주방, 현관(아래 가운데)에서 복도를 따라 거실로 들어간다.
 * 1등급 원룸, 2등급 원룸 + 화장실, 3등급 투룸(침실 · 거실), 4등급 쓰리룸, 5등급 안방 + 방 둘.
 * 값은 바닥 왼쪽 위 모서리에서 잰 거리. 세로 벽은 [x, [위 끝, 아래 끝][]], 가로 벽은 [y, [왼 끝, 오른 끝][]] — 끊긴 곳이 방문.
 * 바닥 · 벽지는 집에 하나(사용자 「벽지랑 바닥은 한집에 하나만」).
 */
type WallPlan = { v: [number, [number, number][]][]; h: [number, [number, number][]][]; rooms: [string, number, number][] };
export const ROOM_SPLITS: Record<HouseGrade, WallPlan> = {
  1: { v: [], h: [], rooms: [['원룸', 450, 300]] },
  2: { v: [[340, [[430, 520], [690, 750]]]], h: [[430, [[0, 340]]]], rooms: [['방 · 주방', 700, 330], ['화장실', 170, 600]] },
  3: { v: [[600, [[0, 560]]], [380, [[560, 640], [810, 900]]]], h: [[560, [[0, 400], [580, 600]]]],
    rooms: [['침실', 300, 280], ['거실', 1050, 300], ['주방', 1260, 720], ['화장실', 190, 740]] },
  4: { v: [[650, [[0, 580]]], [1350, [[0, 580]]], [440, [[580, 680], [850, 1100]]]], h: [[580, [[0, 450], [630, 650]]], [580, [[1350, 1370], [1550, 1900]]]],
    rooms: [['침실 1', 325, 290], ['거실', 1000, 320], ['침실 2', 1625, 290], ['화장실', 220, 850], ['주방 · 식당', 1600, 860]] },
  5: { v: [[760, [[0, 660]]], [1640, [[0, 620]]], [480, [[660, 760], [930, 1350]]], [2000, [[620, 640], [810, 1350]]]],
    h: [[660, [[0, 560], [740, 760]]], [620, [[1640, 1660], [1840, 2400]]]],
    rooms: [['안방', 380, 330], ['거실', 1200, 330], ['침실 2', 2020, 310], ['화장실', 240, 1000], ['주방 · 식당', 1460, 1000], ['침실 3', 2200, 990]] },
};
/** 낮은 벽 두께(바닥에서 막는 폭) · 앞면 높이(그림) */
export const SPLIT_THICK = 26;
export const SPLIT_FACE = 64;
export interface SplitWall { dir: 'v' | 'h'; left: number; right: number; top: number; bottom: number }
/** 그 등급 방의 사이 벽(방 판 좌표, 바닥을 차지하는 칸) */
export function roomWalls(g: HouseGrade): SplitWall[] {
  const f = roomFloor(g), p = ROOM_SPLITS[g], t = SPLIT_THICK / 2;
  return [
    ...p.v.flatMap(([x, segs]) => segs.map(([a, b]) => ({ dir: 'v' as const, left: f.left + x - t, right: f.left + x + t, top: f.top + a, bottom: f.top + b }))),
    ...p.h.flatMap(([y, segs]) => segs.map(([a, b]) => ({ dir: 'h' as const, left: f.left + a, right: f.left + b, top: f.top + y - SPLIT_THICK, bottom: f.top + y }))),
  ];
}

const maps = new Map<HouseGrade, GameMap>();
/** 그 등급 방의 지도(막힌 곳은 바깥 벽과 방 사이 낮은 벽) */
export const roomMap = (g: HouseGrade): GameMap => {
  let m = maps.get(g);
  if (!m) { m = buildMap([], roomArea(g), { blocks: roomWalls(g).map(({ left, right, top, bottom }) => ({ left, right, top, bottom })) }); maps.set(g, m); }
  return m;
};

/** 방 그림: 집 종류마다 바닥 무늬 · 뒷벽 · 현관 깔개 */
export const roomArt = (style: HouseStyle) => ({ floor: `/space/houses/${style}room-floor.webp`, wall: `/space/houses/${style}room-wall.webp`, mat: `/space/houses/${style}room-mat.webp` });
/** 벽 테두리 색(집 종류마다 그림의 들보 색) */
export const ROOM_TRIM: Record<HouseStyle, string> = { m: '#8a4a23', w: '#a5672d', f: '#6b4322' };
