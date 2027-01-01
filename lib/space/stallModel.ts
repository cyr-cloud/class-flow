// 학생이 여는 천막(GAME-309): 서버와 화면이 함께 쓰는 모양. 규칙은 DB(202612301500_stall_brands, 202612301800_stall_sets)가 정한다. 신청 하나 = 세 개 세트
export type StallKind = 'costume' | 'ride' | 'deco';
/** 세트의 종류. 세 개가 서로 다르면 mix(GAME-355) */
export type StallSet = StallKind | 'mix';
/** new 쓰는 중, wait 확인 중, ok 승인, no 반려, cancel 취소, done 전달함 */
export type StallStatus = 'new' | 'wait' | 'ok' | 'no' | 'cancel' | 'done';
/** 세트 안의 물건 하나. 예약은 하나씩 한다 */
export interface StallPiece { id: number; n: number; kind: StallKind; price: number; character: number | null; title: string; ref: string | null; count: number; bought: boolean; can: boolean; image?: string | null; characterName?: string | null }
export interface StallItem {
  id: number; brand: string; maker: string | null; logo: boolean; about: string; brandAbout: string | null; kind: StallSet; title: string; /** 셋 중 가장 싼 값. 예약 값은 물건마다 다르다 */ price: number; week: string;
  slot: number | null; status: StallStatus; count: number; mine: boolean; pieces: StallPiece[]; reason?: string | null; earned?: number;
  /** 잠깐 열리는 로고 주소 */ logoImage?: string | null;
}
export interface StallBoard {
  /** 이번 주에 남은 천막 자리(승인된 만큼 준다)와 확인을 기다리는 신청 수 */ left?: number; waiting?: number;
  applyWeek: string | null; friday: string; selling: boolean; balance: number; brand: { name: string; about: string; logo: boolean; ok: boolean; /** 저장된 내 로고 */ logoImage?: string | null } | null;
  stalls: StallItem[]; applied: StallItem[]; orders: StallItem[]; /** 옷을 신청할 수 있는 캐릭터: 내 캐릭터(1~96번)와 오피스, 중세(1~32번) */ characters: { id: number; name: string; mine: boolean }[];
}
export interface StallBrand { maker: string; name: string; about: string; logo: boolean; users: number; next: string | null; items: StallItem[]; logoImage?: string | null }

/** 이번 주 신청을 받는 중인데 자리가 다 찼나 */
export const stallFull = (b: Pick<StallBoard, 'applyWeek' | 'left'> | null | undefined) => !!b?.applyWeek && b.left === 0;
/** 다음 신청이 열리는 월요일 */
export const stallNext = (week: string) => stallDay(week, 3);
export const STALL_PRICE: Record<StallKind, number> = { costume: 50, ride: 250, deco: 15 };
/** 상점 정가. 야시장에서는 반값에 판다 */
export const STALL_LIST: Record<StallKind, number> = { costume: 100, ride: 500, deco: 30 };
export const STALL_KIND: Record<StallKind, string> = { costume: '옷', ride: '탈것', deco: '꾸미기' };
export const STALL_KINDS = ['costume', 'ride', 'deco'] as const;
export const isStallKind = (v: unknown): v is StallKind => STALL_KINDS.includes(v as StallKind);
/** 세트에 든 것: 「옷 2, 꾸미기 1」 */
export const stallMix = (l: { kind: StallKind }[]) => STALL_KINDS.map((k) => [k, l.filter((p) => p.kind === k).length] as const).filter(([, n]) => n > 0).map(([k, n]) => `${STALL_KIND[k]} ${n}`).join(', ');
/** 판매 랭킹(GAME-356): 학생 천막에서 팔린 수. brand 브랜드, 나머지는 물건 */
export interface StallRankRow { span: 'all' | 'month'; what: 'brand' | StallKind; place: number; title: string; brand: string; sold: number; item: number | null; n: number | null; maker: string | null; image?: string | null }
export interface StallRank { month: string; rows: StallRankRow[] }
/** 오피스와 중세 왕국 캐릭터는 가지고 있지 않아도 옷을 신청할 수 있다 */
export const STALL_FREE_CHARS = 32;
export const STALL_ART = { MAX: 1024, MIN: 400, LOGO: 256, BYTES: 700 * 1024 };
export const STALL_STATE: Record<StallStatus, string> = { new: '쓰는 중', wait: '선생님이 확인하고 있어요', ok: '승인됐어요', no: '다시 준비해 주세요', cancel: '취소됐어요', done: '모두에게 보냈어요' };
const day = (d: string, add = 0) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + add); return t; };
/** 1월 8일 */
export const stallDay = (d: string, add = 0) => { const t = day(d, add); return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`; };
/** 파는 주말과 보내는 날(금요일에서 열흘 뒤 월요일) */
export const stallWeekend = (friday: string) => `${stallDay(friday)}부터 ${stallDay(friday, 2)}까지`;
export const stallSend = (friday: string) => stallDay(friday, 10);
/** 파는 날이 지났는데 하나도 안 팔린 세트: 만들지 않는다 */
export const stallUnsold = (i: StallItem, today: string) => i.status === 'ok' && i.count === 0 && today >= day(i.week, 3).toISOString().slice(0, 10);

/** 천막 팻말의 값. 「15개부터」는 열다섯 개 이상 사야 하는 말로 읽혀서(2027-01-01 사용자) 발자국 값이라고 적는다 */
export const stallPrice = (pieces: { price: number }[]) => { const p = pieces.map((x) => x.price), a = Math.min(...p), b = Math.max(...p); return p.length ? `발자국 ${a === b ? a : `${a}~${b}`}개` : ''; };
