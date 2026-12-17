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

const maps = new Map<HouseGrade, GameMap>();
/** 그 등급 방의 지도(가구가 없어 막힌 곳은 벽뿐) */
export const roomMap = (g: HouseGrade): GameMap => { let m = maps.get(g); if (!m) { m = buildMap([], roomArea(g)); maps.set(g, m); } return m; };

/** 방 그림: 집 종류마다 바닥 무늬 · 뒷벽 · 현관 깔개 */
export const roomArt = (style: HouseStyle) => ({ floor: `/space/houses/${style}room-floor.webp`, wall: `/space/houses/${style}room-wall.webp`, mat: `/space/houses/${style}room-mat.webp` });
/** 벽 테두리 색(집 종류마다 그림의 들보 색) */
export const ROOM_TRIM: Record<HouseStyle, string> = { m: '#8a4a23', w: '#a5672d', f: '#6b4322' };
