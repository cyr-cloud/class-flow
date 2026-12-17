/** 분양 집(GAME-211). 빈 집은 1등급 그림 + 팻말, 입주하면 등급(1~5)마다 그림이 바뀐다.
 *  자리는 지도의 오두막 · 풍차와 같다(medieval.ts · fantasy.ts PLACED). 2026-12-17 사용자 결정:
 *  풍차도 집으로 · 판타지 주 월세 2,000 · 마당은 3등급부터 · 마당 자리 두 칸은 집주인이 고른다 */
export type HouseZone = 'medieval' | 'fantasy';
/** m 중세 오두막 · w 중세 풍차 집 · f 판타지 오두막 */
export type HouseStyle = 'm' | 'w' | 'f';
export type HouseGrade = 1 | 2 | 3 | 4 | 5;
export interface House { id: string; zone: HouseZone; style: HouseStyle; kind: 'cottage' | 'windmill' | 'fcottage'; x: number; y: number }
/** 입주한 집의 상태. 없으면(null) 빈 집. yard: 마당 두 칸(왼쪽 · 오른쪽)에 둔 드래곤 · 신수 그림 */
export interface HouseState { grade: HouseGrade; owner: string; yard?: [YardPet | null, YardPet | null] }
export interface YardPet { src: string; /** 다 자랐을 때 지도 위 폭(pets.ts RIDE_SEAT.w) */ w: number }

export const HOUSES: House[] = [
  { id: 'm1', zone: 'medieval', style: 'm', kind: 'cottage', x: 360, y: 2300 },
  { id: 'm2', zone: 'medieval', style: 'm', kind: 'cottage', x: 5060, y: 2700 },
  { id: 'm3', zone: 'medieval', style: 'w', kind: 'windmill', x: 600, y: 3260 },
  { id: 'f1', zone: 'fantasy', style: 'f', kind: 'fcottage', x: 420, y: 2300 },
  { id: 'f2', zone: 'fantasy', style: 'f', kind: 'fcottage', x: 4800, y: 820 },
];
export const HOUSE_KINDS: ReadonlySet<string> = new Set(HOUSES.map((h) => h.kind));
export const houseAt = (zone: string, kind: string, x: number, y: number) => HOUSES.find((h) => h.zone === zone && h.kind === kind && h.x === x && h.y === y) ?? null;

/** 주 월세(발자국). 등급과 상관없이 존마다 하나 */
export const HOUSE_RENT: Record<HouseZone, number> = { medieval: 1500, fantasy: 2000 };
export const HOUSE_NAMES: Record<HouseStyle, string> = { m: '영주의 집', w: '풍차 집', f: '숲지기의 집' };

/** 등급별 그림의 지도 위 크기(가로, 세로). 3등급 폭이 옛 오두막 폭(400)과 같다 */
const SIZES: Record<HouseStyle, [number, number][]> = {
  m: [[253, 294], [377, 334], [400, 394], [480, 436], [551, 451]],
  w: [[236, 358], [302, 413], [403, 474], [453, 544], [526, 567]],
  f: [[240, 281], [377, 320], [400, 380], [471, 427], [634, 396]],
};
const FILE: Record<HouseStyle, string> = { m: 'mhouse', w: 'whouse', f: 'fhouse' };
const src = (name: string) => `/space/houses/${name}.webp`;

/** 마당(3등급부터): 집 바닥선 조금 위에서 시작해 아래로 깔린다 */
export const YARD = { from: 3, w: 640, h: 215, top: -18 } as const;
/** 마당의 드래곤 · 신수: 문 왼쪽 · 오른쪽, 같은 바닥선, 원래 크기의 56% */
export const YARD_PET = { scale: 0.56, dx: [-185, 190], dy: 165 } as const;
/** 빈 집 팻말: 문 오른쪽 앞 */
export const HOUSE_SIGN = { dx: 170, dy: 40, w: 100, h: 130 } as const;

export interface Piece { src: string; left: number; top: number; w: number; h?: number; /** 겹치는 순서 기준(바닥선 y). 0이면 바닥에 깔린다 */ z: number }
export interface HouseLook { grade: HouseGrade; vacant: boolean; house: Piece; yard: Piece | null; sign: Piece | null; pets: Piece[]; /** 문패(집 위 글자) 자리 */ plate: { x: number; y: number } }

/** 집 한 채를 그릴 조각들. 화면은 이것만 보고 그린다 */
export function houseLook(h: House, state: HouseState | null): HouseLook {
  const grade = state?.grade ?? 1, [w, ht] = SIZES[h.style][grade - 1], zoneKey = h.zone === 'fantasy' ? 'f' : 'm';
  const yardOn = !!state && grade >= YARD.from;
  return {
    grade, vacant: !state,
    house: { src: src(`${FILE[h.style]}-${grade}`), left: h.x - w / 2, top: h.y - ht, w, h: ht, z: h.y },
    yard: yardOn ? { src: src(`${zoneKey}yard`), left: h.x - YARD.w / 2, top: h.y + YARD.top, w: YARD.w, h: YARD.h, z: 0 } : null,
    sign: state ? null : { src: src(`${zoneKey}sign`), left: h.x + HOUSE_SIGN.dx - HOUSE_SIGN.w / 2, top: h.y + HOUSE_SIGN.dy - HOUSE_SIGN.h, w: HOUSE_SIGN.w, h: HOUSE_SIGN.h, z: h.y + HOUSE_SIGN.dy },
    pets: yardOn ? (state.yard ?? []).flatMap((p, i) => {
      if (!p) return [];
      const pw = Math.round(p.w * YARD_PET.scale);
      // 세로는 그림 비율대로(화면에서 height: auto), 바닥선에 맞춰 세운다
      return [{ src: p.src, left: h.x + YARD_PET.dx[i] - pw / 2, top: h.y + YARD_PET.dy, w: pw, z: h.y + YARD_PET.dy }];
    }) : [],
    plate: { x: h.x, y: h.y - ht - 10 },
  };
}
