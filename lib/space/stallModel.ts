// 학생이 여는 천막(GAME-309): 서버와 화면이 함께 쓰는 모양. 규칙은 DB(202612301500_stall_brands)가 정한다
export type StallKind = 'costume' | 'ride';
/** new 쓰는 중, wait 확인 중, ok 승인, no 반려, cancel 취소, done 전달함 */
export type StallStatus = 'new' | 'wait' | 'ok' | 'no' | 'cancel' | 'done';
export interface StallItem {
  id: number; brand: string; maker: string | null; logo: boolean; about: string; brandAbout: string | null; kind: StallKind; character: number | null; title: string; price: number; week: string;
  slot: number | null; status: StallStatus; ref: string | null; count: number; mine: boolean; bought: boolean; can: boolean; reason?: string | null; earned?: number;
  /** 잠깐 열리는 그림 주소 */ image?: string | null; logoImage?: string | null; characterName?: string | null;
}
export interface StallBoard {
  applyWeek: string | null; friday: string; selling: boolean; balance: number; brand: { name: string; about: string; logo: boolean; ok: boolean } | null;
  stalls: StallItem[]; applied: StallItem[]; orders: StallItem[]; /** 내가 가진 캐릭터(1~96번) */ characters: { id: number; name: string }[];
}
export interface StallBrand { maker: string; name: string; about: string; logo: boolean; users: number; next: string | null; items: StallItem[]; logoImage?: string | null }

export const STALL_PRICE: Record<StallKind, number> = { costume: 50, ride: 250 };
export const STALL_KIND: Record<StallKind, string> = { costume: '옷', ride: '탈것' };
export const STALL_ART = { MAX: 1024, MIN: 400, LOGO: 256, BYTES: 700 * 1024 };
export const STALL_STATE: Record<StallStatus, string> = { new: '쓰는 중', wait: '선생님이 확인하고 있어요', ok: '승인됐어요', no: '다시 준비해 주세요', cancel: '취소됐어요', done: '모두에게 보냈어요' };
const day = (d: string, add = 0) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + add); return t; };
/** 1월 8일 */
export const stallDay = (d: string, add = 0) => { const t = day(d, add); return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일`; };
/** 파는 주말과 보내는 날(금요일에서 열흘 뒤 월요일) */
export const stallWeekend = (friday: string) => `${stallDay(friday)}부터 ${stallDay(friday, 2)}까지`;
export const stallSend = (friday: string) => stallDay(friday, 10);
