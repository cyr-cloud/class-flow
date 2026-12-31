/** 분양 집(GAME-211). 빈 집은 1등급 그림 + 팻말, 입주하면 등급(1~5)마다 그림이 바뀐다.
 *  자리는 지도의 오두막 · 풍차와 같다(medieval.ts · fantasy.ts PLACED). 2026-12-17 사용자 결정:
 *  풍차도 집으로 · 판타지 주 월세 1,800(처음 2,000에서 낮춤) · 마당은 3등급부터 · 마당 자리 두 칸은 집주인이 고른다 */
export type HouseZone = 'medieval' | 'fantasy';
/** m 중세 오두막 · w 중세 풍차 집 · f 판타지 오두막 */
export type HouseStyle = 'm' | 'w' | 'f';
export type HouseGrade = 1 | 2 | 3 | 4 | 5;
export interface House { id: string; zone: HouseZone; style: HouseStyle; kind: 'cottage' | 'windmill' | 'fcottage'; x: number; y: number }
/** 입주한 집의 상태. 없으면(null) 빈 집. yard: 마당 두 칸(왼쪽 · 오른쪽)에 둔 드래곤 · 신수 그림 */
export interface HouseState { grade: HouseGrade; owner: string; yard?: [YardPet | null, YardPet | null]; /** 한 줄 인사말(문패 아래) */ greet?: string }
export interface YardPet { src: string; /** 다 자랐을 때 지도 위 폭(pets.ts RIDE_SEAT.w) */ w: number }

export const HOUSES: House[] = [
  { id: 'm1', zone: 'medieval', style: 'm', kind: 'cottage', x: 360, y: 2300 },
  { id: 'm2', zone: 'medieval', style: 'm', kind: 'cottage', x: 5060, y: 2700 },
  { id: 'm3', zone: 'medieval', style: 'w', kind: 'windmill', x: 600, y: 3260 },
  // f1은 옛 오두막 자리(420,2300)가 굽은 길 위라 두 길 사이 풀밭으로 옮겼다(2026-12-17 사용자 「판타지 모험대 집은 왜 길에 있어?」 → 「B」)
  { id: 'f1', zone: 'fantasy', style: 'f', kind: 'fcottage', x: 820, y: 2230 },
  { id: 'f2', zone: 'fantasy', style: 'f', kind: 'fcottage', x: 4800, y: 820 },
  // 더 지은 집(2026-12-17 사용자 「남는 공간에 집 몇채 더」「5단계 기준으로」): 5등급 집 + 마당이 길 · 물체에 닿지 않는 풀밭
  { id: 'm4', zone: 'medieval', style: 'm', kind: 'cottage', x: 1605, y: 2155 },
  { id: 'f3', zone: 'fantasy', style: 'f', kind: 'fcottage', x: 3745, y: 2875 },
];
export const HOUSE_KINDS: ReadonlySet<string> = new Set(HOUSES.map((h) => h.kind));
export const houseAt = (zone: string, kind: string, x: number, y: number) => HOUSES.find((h) => h.zone === zone && h.kind === kind && h.x === x && h.y === y) ?? null;

/** 주 월세(발자국). 등급과 상관없이 존마다 하나. 다음 존으로 갈 때마다 300씩 오른다(2026-12-17 사용자 「판타지 1800으로 낮춰, 앞으로 다음존 갈때마다 주세는 300씩」) */
export const HOUSE_RENT: Record<HouseZone, number> = { medieval: 1500, fantasy: 1800 };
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
/** 마당의 드래곤 · 신수: 문 왼쪽 · 오른쪽, 같은 바닥선, 원래 크기의 56%. 아기처럼 작은 친구도 잘 보이게 폭이 min보다 작아지지 않는다
 *  (2026-12-17 사용자 「너무 작아서 보이지도 않아, 애기 드래곤은 크기좀 키워야할듯」「실제 크기 상관없이 그냥 여기선 잘 보이게」) */
export const YARD_PET = { scale: 0.56, min: 110, dx: [-185, 190], dy: 165 } as const;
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
      const pw = Math.max(YARD_PET.min, Math.round(p.w * YARD_PET.scale));
      // 세로는 그림 비율대로(화면에서 height: auto), 바닥선에 맞춰 세운다
      return [{ src: p.src, left: h.x + YARD_PET.dx[i] - pw / 2, top: h.y + YARD_PET.dy, w: pw, z: h.y + YARD_PET.dy }];
    }) : [],
    plate: { x: h.x, y: h.y - ht - 10 },
  };
}

/** 막히는 밑동(걷지 못하는 칸). 집이 커지면 같이 넓어진다: 그림 폭의 87%, 깊이는 지도 값(world.ts KINDS)과 같다 */
export const HOUSE_BASE_DEPTH: Record<HouseStyle, number> = { m: 100, w: 90, f: 100 };
export function houseBlock(h: House, grade: number): { left: number; right: number; top: number; bottom: number } {
  const half = Math.round(SIZES[h.style][Math.max(1, Math.min(5, grade)) - 1][0] * 0.87 / 2);
  return { left: h.x - half, right: h.x + half, top: h.y - HOUSE_BASE_DEPTH[h.style], bottom: h.y };
}
/** 「내 집으로 가기」(2등급부터): 어디서든 내 집 문 앞으로. 자리는 마을 서버(chat-server/space.mjs HOUSE_DOORS)와 같은 값이어야 한다(tests/houses.test.mjs가 맞춰 본다) */
export const HOUSE_GO_FROM = 2;
export const houseDoor = (h: House): { place: HouseZone; x: number; y: number } => ({ place: h.zone, x: h.x, y: h.y + 60 });
/** 그림마다 문 가운데의 가로 위치(그림 폭 비율). 풍차 3~5등급 · 중세 4 · 5등급은 문이 오른쪽에 있다(확인판으로 맞춤) */
export const DOOR_X: Record<HouseStyle, number[]> = { f: [0.56, 0.5, 0.5, 0.5, 0.5], m: [0.56, 0.5, 0.5, 0.58, 0.6], w: [0.5, 0.5, 0.62, 0.62, 0.66] };
/** 문 바로 앞 들어가는 자리(2026-12-18 사용자 「그냥 그 앞으로 가면 알아서 들어가지게, 대신 좁게 범위 잡아」): 문 가운데 ±40, 집 밑동에서 아래로 45까지.
 *  집에서 나오면 문 앞 80~100 아래에 서므로 이 칸 밖이다 — 나오자마자 다시 들어가지 않는다 */
export const doorSpot = (h: House, grade: number) => {
  const g = Math.max(1, Math.min(5, grade));
  return { x: Math.round(h.x + (DOOR_X[h.style][g - 1] - 0.5) * SIZES[h.style][g - 1][0]), y: h.y + 25 };
};
export const atDoor = (h: House, grade: number, p: { x: number; y: number }) => {
  const d = doorSpot(h, grade);
  return Math.abs(p.x - d.x) <= 40 && p.y >= h.y - 5 && p.y <= h.y + 45;
};
/** 마감 24시간 전부터는 화면 위에 남은 시간이 계속 보인다 */
export const RENT_LAST_MS = 24 * 3600 * 1000;

/** 등급 올리는 값(발자국): [1→2, 2→3, 3→4, 4→5]. DB(docs/sql/20261217_house_rent.sql)와 같아야 한다 */
export const HOUSE_UPGRADE: Record<HouseZone, [number, number, number, number]> = { medieval: [1500, 3000, 5000, 8000], fantasy: [2000, 4000, 7000, 12000] };
export const upgradeCost = (h: House, grade: number): number | null => HOUSE_UPGRADE[h.zone][grade - 1] ?? null;
export const WEEK_MS = 7 * 24 * 3600 * 1000;
/** 마감 3일 전부터 마을에 들어올 때마다 경고한다 */
export const RENT_WARN_MS = 3 * 24 * 3600 * 1000;

/** 서버가 내려 주는 집 상태(house_state). 목록에 없는 집은 빈 집 */
export interface HouseInfo { id: string; owner: string; mine: boolean; grade: HouseGrade; paidUntil: string; weeks: number; /** 마당 두 칸의 표시 값(pets.ts petTag: mars3 · cheongryong2). 빈 칸은 null */ yard: [string | null, string | null]; /** 집주인이 마당을 직접 골랐는지 */ picked: boolean; /** 한 줄 인사말(없으면 '') */ greet: string; /** 신고가 쌓여 가려짐(집주인 · 관리자에게만 온다) */ greetHidden: boolean; /** 내가 신고했는지 */ reported: boolean; /** 신고 수(관리자만) */ reports: number;
  /** 룸메이트(GAME-287) 이름, 내가 룸메이트인지, 다음 월세 날에 나가는지, 집주인이 부탁하고 기다리는 사람 */ mate: string | null; mateMe: boolean; mateEnds: boolean; asked: string | null }
export const MATE_DOS = ['ask', 'cancel', 'yes', 'no', 'out', 'stay'] as const;
export type MateDo = (typeof MATE_DOS)[number];
export const isMateDo = (v: unknown): v is MateDo => MATE_DOS.includes(v as MateDo);
/** 문패와 집 이름에 쓸 사는 사람. 룸메이트가 있으면 둘 다 */
export const dwellers = (h: { owner: string; mate?: string | null }) => (h.mate ? `${h.owner}, ${h.mate}` : h.owner);
/** 내가 가진 드래곤 · 신수(마당 고르기용) */
export interface HousePet { id: string; tag: string }
export interface HouseLost { id: number; house: string; grade: number; why: 'unpaid' | 'left'; at: string }
export interface HouseBoard { now: string; balance: number; houses: HouseInfo[]; lost: HouseLost[]; pets: HousePet[]; /** 관리자(인사말 지우기) */ admin: boolean; /** 나에게 온 룸메이트 부탁 */ asks: { house: string; owner: string }[] }
export const isHouseId = (v: unknown): v is string => typeof v === 'string' && HOUSES.some((h) => h.id === v);
export const HOUSE_DOS = ['rent', 'prepay', 'upgrade', 'leave', 'seen', 'yard', 'greet', 'report', 'ungreet'] as const;
export type HouseDo = (typeof HOUSE_DOS)[number];
export const isHouseDo = (v: unknown): v is HouseDo => HOUSE_DOS.includes(v as HouseDo);
/** 한 줄 인사말(2026-12-17 사용자 「직접 쓰는게 나을거같아, 그게 더 재미있을거같아」): 집주인이 직접 쓴다. 길이는 DB 제약과 같다.
 *  남이 쓴 글이 보이므로 신고 3건이면 가려지고 관리자가 지울 수 있다(DB house_act report · ungreet) */
/** 문 앞(E 키로 집 창 열기, 2026-12-17 사용자 「E로도 입주하기 가능하게」): 문 앞 자리(houseDoor)에서 이 거리 안 */
export const HOUSE_NEAR = 150;
export const nearHouseOf = (zone: string, p: { x: number; y: number }): House | null =>
  HOUSES.find((h) => h.zone === zone && Math.hypot(p.x - h.x, p.y - (h.y + 60)) < HOUSE_NEAR) ?? null;
/** E 안내 글: 빈 집은 입주 창, 사는 집은 안으로 들어간다(GAME-212). 집 창(월세 · 등급 · 인사말)은 집을 누르면 열린다 */
export const houseHint = (h: House, board: { houses: { id: string; owner: string; mine: boolean; mate?: string | null; mateMe?: boolean }[] } | null): string => {
  const s = board?.houses.find((x) => x.id === h.id);
  return !s ? '🏠 빈 집 보기, 입주하기' : s.mine || s.mateMe ? '🏠 내 집 들어가기' : `🏠 ${dwellers(s)}의 집 들어가기`;
};
export const HOUSE_GREET_MAX = 30;
export const greetText = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, HOUSE_GREET_MAX) : '');
const tagOf = (v: unknown): string | null => (typeof v === 'string' && /^[a-z]{3,12}[0-4]?$/.test(v) ? v : null);
export function parseBoard(d: unknown): HouseBoard | null {
  const b = d as Partial<HouseBoard> | null;
  if (!b || typeof b.now !== 'string' || !Array.isArray(b.houses)) return null;
  return {
    now: b.now, balance: Number(b.balance) || 0, admin: !!b.admin,
    houses: b.houses.filter((h) => isHouseId(h?.id) && h.grade >= 1 && h.grade <= 5 && typeof h.paidUntil === 'string')
      .map((h) => ({ id: h.id, owner: String(h.owner ?? '이름 없음'), mine: !!h.mine, grade: h.grade, paidUntil: h.paidUntil, weeks: Number(h.weeks) || 1, yard: [tagOf(h.yard?.[0]), tagOf(h.yard?.[1])], picked: !!h.picked, greet: greetText(h.greet), greetHidden: !!h.greetHidden, reported: !!h.reported, reports: Number(h.reports) || 0,
        mate: typeof h.mate === 'string' ? h.mate : null, mateMe: !!h.mateMe, mateEnds: !!h.mateEnds, asked: typeof h.asked === 'string' ? h.asked : null })),
    asks: Array.isArray(b.asks) ? b.asks.filter((a) => isHouseId(a?.house)).map((a) => ({ house: a.house, owner: String(a.owner ?? '이름 없음') })) : [],
    lost: Array.isArray(b.lost) ? b.lost.filter((l) => isHouseId(l?.house)) : [],
    pets: Array.isArray(b.pets) ? b.pets.filter((p) => !!tagOf(p?.id) && !!tagOf(p?.tag)) : [],
  };
}
/** 남은 시간을 「3일 4시간」처럼 */
export function leftText(ms: number): string {
  if (ms <= 0) return '곧 마감';
  const h = Math.floor(ms / 3600000), d = Math.floor(h / 24);
  return d ? `${d}일 ${h % 24}시간` : h ? `${h}시간 ${Math.floor((ms % 3600000) / 60000)}분` : `${Math.max(1, Math.floor(ms / 60000))}분`;
}
export const houseTitle = (h: House) => `${h.zone === 'fantasy' ? '판타지 모험대' : '중세 왕국'}, ${HOUSE_NAMES[h.style]}`;

// 마을 게시판 「룸메 구해요」(GAME-358). DB house_mate_board
export interface MatePost { id: string; name: string; body: string; at: string; mine: boolean; /** 집주인이 쓴 글이면 그 집. 없으면 집을 구하는 글 */ house: string | null; grade: number; hidden: boolean; reported: boolean; wished: boolean }
export interface MateBoard { home: string | null; mate: boolean; admin: boolean; posts: MatePost[]; wishes: { id: string; name: string; house: string }[] }
export const MATE_BOARD_DOS = ['post', 'remove', 'report', 'wish', 'unwish', 'take'] as const;
export const isMateBoardDo = (v: unknown): v is (typeof MATE_BOARD_DOS)[number] => MATE_BOARD_DOS.includes(v as (typeof MATE_BOARD_DOS)[number]);
/** 룸메이트 한 사람이 한 주에 내는 월세 */
export const mateRent = (h: House) => HOUSE_RENT[h.zone] / 2;
export function readMateBoard(v: unknown): MateBoard | null {
  const b = v as Partial<MateBoard> | null; if (!b || !Array.isArray(b.posts)) return null;
  return { home: isHouseId(b.home) ? b.home : null, mate: !!b.mate, admin: !!b.admin,
    posts: b.posts.filter((p) => p && typeof p.id === 'string' && typeof p.body === 'string').map((p) => ({ id: p.id, name: String(p.name ?? '이름 없음'), body: p.body, at: String(p.at), mine: !!p.mine, house: isHouseId(p.house) ? p.house : null, grade: Number(p.grade) || 1, hidden: !!p.hidden, reported: !!p.reported, wished: !!p.wished })),
    wishes: Array.isArray(b.wishes) ? b.wishes.filter((w) => w && typeof w.id === 'string' && isHouseId(w.house)).map((w) => ({ id: w.id, name: String(w.name ?? '이름 없음'), house: w.house })) : [] };
}
