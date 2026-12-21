// 집 안 꾸미기(GAME-212 2단계, 2026-12-18): 방에 놓인 가구 · 바닥 · 벽지와 내가 가진 가구.
// 가구는 계정 것이라 집이 비워져도 남고(사용자 「집이 없어지더라도 내 모습에서 보유 가구 확인할수있게」), 놓은 자리만 집과 함께 사라진다.
// 자리(x · y)는 방 판(houseRoom ROOM_WORLD)에서 가구 바닥 가운데. 값 · 넓이는 DB(docs/sql/20261218_house_furniture.sql)가 다시 지킨다.
import { FURNITURE, LIE_CHIN, LIE_SPOTS, ROOM_FLOORS, ROOM_WALLS, SIT_SPOTS, TABLETOP, TABLE_TOPS, furnitureOf, type Furniture } from './furniture.ts';
import type { ExtraSeat } from './world.ts';
import { ROOM_DOOR, ROOM_WALL, SPLIT_FACE, roomFloor, roomWalls, type SplitWall } from './houseRoom.ts';
import { isHouseId, type HouseGrade } from './houses.ts';

interface Rect { left: number; right: number; top: number; bottom: number }

export interface PlacedItem { id: number; item: string; x: number; y: number; /** 친구 자리에 와 있는 친구의 표시 값(mars3) */ pet: string | null; /** 그 친구 번호(고르기용) */ petId: string | null }
export interface RoomDecor { house: string; mine: boolean; /** 빈 집의 모델하우스(GAME-225): 화면이 그린 전시 가구 */ model?: boolean; grade: HouseGrade; floor: number; wall: number; items: PlacedItem[] }
export interface FurnitureState { balance: number; owned: Record<string, number>; /** 내 집들에 놓은 수 */ used: Record<string, number>; pets: { id: string; tag: string }[] }

export const FURNITURE_DOS = ['buy', 'place', 'move', 'remove', 'skin', 'pet'] as const;
export type FurnitureDo = (typeof FURNITURE_DOS)[number];
export const isFurnitureDo = (v: unknown): v is FurnitureDo => FURNITURE_DOS.includes(v as FurnitureDo);

const int = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : null);
// 바닥 · 벽지 번호 끝은 목록에서 읽는다(2026-12-21 14로 박혀 있어 15번 궁전 바닥이 기본 나무로 보였다)
const SKIN_MAX = Math.max(...ROOM_FLOORS.map((s) => s.id), ...ROOM_WALLS.map((s) => s.id));
const skin = (v: unknown) => { const n = int(v); return n !== null && n >= 0 && n <= SKIN_MAX ? n : 1; };
const counts = (v: unknown): Record<string, number> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v as Record<string, unknown> : {}).flatMap(([k, n]) => (typeof n === 'number' && n > 0 ? [[k, n]] : [])));

/** 서버 응답을 믿을 수 있는 모양으로. 모르는 가구는 버린다(목록이 줄어도 화면이 깨지지 않게) */
export function readRoomDecor(v: unknown): RoomDecor | null {
  const r = v as { house?: unknown; mine?: unknown; grade?: unknown; floor?: unknown; wall?: unknown; items?: unknown } | null;
  const g = int(r?.grade);
  if (!r || !isHouseId(r.house) || g === null || g < 1 || g > 5) return null;
  const items = (Array.isArray(r.items) ? r.items : []).flatMap((i: { id?: unknown; item?: unknown; x?: unknown; y?: unknown; pet?: unknown; petId?: unknown }) => {
    const id = int(i?.id), x = int(i?.x), y = int(i?.y);
    return id !== null && x !== null && y !== null && typeof i.item === 'string' && furnitureOf(i.item)
      ? [{ id, item: i.item, x, y, pet: typeof i.pet === 'string' ? i.pet : null, petId: typeof i.petId === 'string' ? i.petId : null }] : [];
  });
  return { house: r.house, mine: !!r.mine, grade: g as HouseGrade, floor: skin(r.floor), wall: skin(r.wall), items };
}
export function readFurnitureState(v: unknown): FurnitureState | null {
  const s = v as { balance?: unknown; owned?: unknown; used?: unknown; pets?: unknown } | null;
  if (!s || typeof s.balance !== 'number') return null;
  const pets = (Array.isArray(s.pets) ? s.pets : []).flatMap((p: { id?: unknown; tag?: unknown }) => (typeof p?.id === 'string' && typeof p.tag === 'string' ? [{ id: p.id, tag: p.tag }] : []));
  return { balance: s.balance, owned: counts(s.owned), used: counts(s.used), pets };
}

/** 상판 띠(방 좌표): 그 가구가 놓인 자리에서 상판이 그려진 위아래와 좌우 */
export function tableTop(t: { item: string; x: number; y: number }): Rect | null {
  const f = furnitureOf(t.item), band = TABLE_TOPS[t.item];
  if (!f || !band) return null;
  const top = t.y - f.h;
  return { left: t.x - f.w * 0.42, right: t.x + f.w * 0.42, top: Math.round(top + f.h * band[0]), bottom: Math.round(top + f.h * band[1]) };
}
/** 작은 물건(x, y)이 올라가 있는 상판 가구. 여럿이면 앞(아래)에 있는 것 */
export function restingOn(p: { item: string; x: number; y: number; id?: number }, items: readonly PlacedItem[]): PlacedItem | null {
  if (!TABLETOP.has(p.item)) return null;
  let best: PlacedItem | null = null;
  for (const t of items) {
    const r = t.id === p.id ? null : tableTop(t);
    if (r && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom && (!best || t.y > best.y)) best = t;
  }
  return best;
}
/** DB가 상판 위 물건에 허락하는 높이(바닥 위쪽 끝에서 위로). 가장 높은 상판(서서 쓰는 책상 · 작은 책장)보다 넉넉히 */
export const TABLETOP_RISE = 240;

/** 그 등급 방에서 놓을 수 있는 자리로 맞춘다. 바닥 가구 · 깔개는 바닥 안, 벽 장식은 뒷벽 안. 현관 앞은 비워 둔다(드나드는 자리).
 *  작은 물건은 상판 띠 안에 떨어뜨리면 상판 위에 올라간다(items를 줄 때). 바닥 가구는 벽 밑선까지 붙일 수 있다(2026-12-18 사용자 「벽쪽에도 올라갈수있게」) */
export function clampPlace(f: Furniture, grade: HouseGrade, x: number, y: number, items?: readonly PlacedItem[], self?: number): { x: number; y: number } {
  const r = roomFloor(grade);
  if (f.place === 'wall') { const p = clampRaw(f, grade, x, y); return offWall(f, grade, p.x, p.y); }
  if (items && TABLETOP.has(f.id)) {
    // 상판 띠보다 조금 넉넉하게(손이 살짝 빗나가도) 잡고, 띠 안으로 당겨 놓는다
    for (const t of [...items].sort((a, b) => b.y - a.y)) {
      const b = t.id === self ? null : tableTop(t);
      if (b && x >= b.left && x <= b.right && y >= b.top - 24 && y <= b.bottom + 24 && b.top >= r.top - TABLETOP_RISE) {
        return { x: Math.round(Math.max(b.left, Math.min(b.right, x))), y: Math.round(Math.max(b.top, Math.min(b.bottom, y))) };
      }
    }
  }
  const p = clampRaw(f, grade, x, y);
  return offWall(f, grade, p.x, p.y);
}
/** 바닥 안 · 현관 앞 비우기만 지킨 자리 */
function clampRaw(f: Furniture, grade: HouseGrade, x: number, y: number): { x: number; y: number } {
  const r = roomFloor(grade), half = Math.min(f.w / 2, (r.right - r.left) / 2);
  const cx = Math.round(Math.max(r.left + half, Math.min(r.right - half, x)));
  if (f.place === 'wall') return { x: cx, y: Math.round(Math.max(r.top - ROOM_WALL + f.h + 8, Math.min(r.top + 4, y))) };
  let cy = Math.max(r.top + (f.place === 'rug' ? f.h : 6), Math.min(r.bottom - 6, y));
  if (f.place === 'floor' && Math.abs(cx - ROOM_DOOR.x) < f.w / 2 + 110 && cy > ROOM_DOOR.y - 90) cy = ROOM_DOOR.y - 90;
  return { x: cx, y: Math.round(cy) };
}

/** 방 사이 낮은 벽과 겹치는 칸(가구 그림 폭 대부분 · 밑동 깊이). 벽 장식은 뒷벽에 걸린 높이만 */
function footprint(f: Furniture, x: number, y: number): Rect {
  const half = f.place === 'rug' ? f.w / 2 : f.w * 0.45;
  const deep = f.place === 'rug' ? f.h : f.place === 'wall' ? f.h : DEEP[f.id] ?? Math.max(14, Math.min(40, Math.round(f.h * 0.28)));
  return { left: x - half, right: x + half, top: y - deep, bottom: y };
}
/** 그 자리에 놓으면 걸리는 사이 벽(없으면 null). 벽 장식은 세로 벽 머리(뒷벽 아래 SPLIT_FACE)와만 겹친다 */
export function splitHit(f: Furniture, grade: HouseGrade, x: number, y: number): SplitWall | null {
  const b = footprint(f, x, y), top = roomFloor(grade).top;
  for (const w of roomWalls(grade)) {
    if (f.place === 'wall') { if (w.dir === 'v' && w.top <= top + 1 && b.right > w.left && b.left < w.right && b.bottom > top - SPLIT_FACE) return w; continue; }
    if (b.right > w.left && b.left < w.right && b.bottom > w.top && b.top < w.bottom) return w;
  }
  return null;
}
/** 사이 벽에 걸리면 벽에 걸리지 않는 가장 가까운 자리로 비켜 놓는다(벽 위에는 놓지 않는다, 2026-12-21 방 나누기).
 *  벽 장식은 옆으로만, 바닥 가구 · 깔개는 둘레를 넓혀 가며 찾는다 */
function offWall(f: Furniture, grade: HouseGrade, x: number, y: number): { x: number; y: number } {
  if (!splitHit(f, grade, x, y)) return { x, y };
  for (let r = 12; r <= 900; r += 12) {
    const tries: [number, number][] = f.place === 'wall' ? [[r, 0], [-r, 0]] : Array.from({ length: 16 }, (_, i) => [Math.round(Math.cos((i * Math.PI) / 8) * r), Math.round(Math.sin((i * Math.PI) / 8) * r)]);
    for (const [dx, dy] of tries) {
      const p = clampRaw(f, grade, x + dx, y + dy);
      if (!splitHit(f, grade, p.x, p.y)) return p;
    }
  }
  return { x, y };
}

/** 누워 있는 가구(침대)는 그림 대부분이 바닥을 차지한다. 나머지는 밑동만 막는다 */
const DEEP: Record<string, number> = { 'bed-single': 130, 'bed-double': 125, 'bed-canopy': 125, 'bed-bunk': 145, hammock: 180, kotatsu: 55, 'table-long': 46, 'chess-table': 50,
  // 세트 침대도 나무 침대처럼 그림 키의 70%를 막는다
  ...Object.fromEntries(FURNITURE.filter((f) => f.cat === 'set' && f.id.endsWith('-bed')).map((f) => [f.id, Math.round(f.h * 0.7)])) };
/** 걸을 때 막히는 칸. 깔개 · 벽 장식은 막지 않는다 */
export function furnitureBlock(p: { item: string; x: number; y: number }, items?: readonly PlacedItem[]): Rect | null {
  const f = furnitureOf(p.item);
  if (!f || f.place !== 'floor') return null;
  // 상판 위 물건은 상판 가구가 이미 막는다
  if (items && restingOn(p, items)) return null;
  const deep = DEEP[f.id] ?? Math.max(14, Math.min(40, Math.round(f.h * 0.28)));
  return { left: p.x - f.w * 0.4, right: p.x + f.w * 0.4, top: p.y - deep, bottom: p.y - 2 };
}
/** 겹치는 순서: 깔개는 바닥 바로 위, 벽 장식은 그 위, 바닥 가구는 발 줄(y)대로 사람과 섞인다 */
/** 천장에 매다는 벽 장식은 창문 · 액자보다 앞(2026-12-19 사용자 「샹들리에는 창문보다 앞에 오게」) */
const HANGING = new Set(['chandelier', 'string-lights', 'hanging-plant', 'sr-garland']);
export const furnitureZ = (f: Furniture, y: number, on?: { y: number } | null) => (f.place === 'rug' ? 1 : f.place === 'wall' ? (HANGING.has(f.id) ? 3 : 2) : on ? Math.round(on.y) + 1 : Math.round(y));

/** 놓인 가구가 만드는 앉을 · 누울 자리(GAME-212 「침대랑 소파에 앉기·눕기」). 방 지도에 넣으면 앉기(Space)가 그 자리를 찾는다 */
export function furnitureSeats(items: { item: string; x: number; y: number }[]): ExtraSeat[] {
  return items.flatMap((i) => {
    const f = furnitureOf(i.item);
    if (!f) return [];
    const sits = (SIT_SPOTS[f.id] ?? []).map((s) => ({ x: i.x + s.x, y: i.y + 2, lift: s.lift }));
    const spots = LIE_SPOTS[f.id] ?? [];
    // 침대 칸: 침대 그림 둘레 40까지. 넓은 침대는 좌우 가운데에서, 이층 침대는 위아래 가운데에서 나눈다(위 칸이 먼저)
    const L = i.x - f.w / 2 - 40, R = i.x + f.w / 2 + 40, T = i.y - f.h - 40, B = i.y + 40, mid = i.y - f.h / 2;
    const lies = spots.map((s, k) => {
      const area = spots.length < 2 ? { left: L, right: R, top: T, bottom: B }
        : f.id === 'bed-bunk' ? { left: L, right: R, top: k === 0 ? T : mid, bottom: k === 0 ? mid : B }
        : { left: s.x < 0 ? L : i.x, right: s.x < 0 ? i.x : R, top: T, bottom: B };
      return { x: i.x + s.x, y: i.y + 2, lift: null, lie: { x: i.x - f.w / 2 + f.w * s.head, y: i.y - f.h + f.h * s.cover[0] - (s.chin ?? LIE_CHIN) }, area };
    });
    return [...sits, ...lies];
  });
}
