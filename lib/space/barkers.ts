// 천막 앞 호객꾼 둘(GAME-339, 2026-12-31 사용자 「호객행위 하듯이 팻말 든 사람들이 지나다니면 더 재밌을거같긴한데」 「엑스트라로 등장하는 애들처럼 눈을 점으로 만들어서」)
// 오가는 자리는 시각으로 정해서 모두 같은 모습을 보고, 다가와 말을 거는 것은 내 화면에서만 한다. 길을 막지 않는다
import { APPLY_STAND, CHRISTMAS, walkable, type Spot } from './world.ts';

export type BarkerMode = 'apply' | 'full' | 'soon' | 'open';
export interface Barker { id: 'man' | 'woman'; name: string; /** 오가는 길 */ from: Spot; to: Spot; /** 서로 어긋나게(초) */ lag: number; /** 부르는 동작에 쓰는 칸(줄, 칸) */ calls: [number, number][]; /** 줄마다 막대가 있는 자리(몸 가운데에서) */ stick: [number, number, number, number] }
const y = APPLY_STAND.y + (CHRISTMAS ? 168 : 36), x = APPLY_STAND.x;
export const BARKERS: Barker[] = [
  { id: 'man', name: '야시장 청년', from: { x: x - 500, y }, to: { x: x - 290, y }, lag: 0, calls: [[3, 1], [3, 2], [3, 3]], stick: [-23, -28, -27, -27] },
  { id: 'woman', name: '야시장 아주머니', from: { x: x + (CHRISTMAS ? 370 : 500), y }, to: { x: x + 290, y }, lag: 5, calls: [[1, 1], [3, 3], [3, 0]], stick: [-22, -24, 25, -24] },
];
const WALK = 5, CALL = 3, LAP = (WALK + CALL) * 2;
export interface BarkerPose extends Spot { /** 그림 줄: 0 옆, 1 앞, 2 뒤, 3 서서 */ row: number; col: number; left: boolean; call: boolean }
export function barkerAt(b: Barker, sec: number): BarkerPose {
  const t = ((sec + b.lag) % LAP + LAP) % LAP, back = t >= LAP / 2, u = back ? t - LAP / 2 : t, walk = u < WALK, k = Math.min(1, u / WALK), p = back ? 1 - k : k;
  const at = { x: b.from.x + (b.to.x - b.from.x) * p, y: b.from.y + (b.to.y - b.from.y) * p };
  if (walk) return { ...at, row: 0, col: Math.floor(sec * 6) % 4, left: (b.to.x < b.from.x) !== back, call: false };
  const [row, col] = b.calls[Math.floor((u - WALK) * 1.6) % b.calls.length];
  return { ...at, row, col, left: false, call: true };
}

/** 이 안으로 지나가면 다가와 말을 건다. 원래 자리에서 LEASH보다 멀리는 안 가고, 한 사람에게 1분에 한 번만 */
/** 천막의 큰 팻말을 가리지 않는 자리인가 */
export const besideTent = (p: Spot) => walkable(p) && (Math.abs(p.x - x) >= 200 || p.y > APPLY_STAND.y + 170);
export const TOUT_NEAR = 250, TOUT_STOP = 100, LEASH = 170, TOUT_REST = 60_000, TOUT_TALK = 3800, TOUT_SPEED = 150;
/** 내 쪽으로 한 걸음(움직였으면 true). 못 가는 곳으로는 가지 않는다 */
export function approach(base: Spot, off: { dx: number; dy: number }, me: Spot, ms: number, ok: (p: Spot) => boolean = besideTent): boolean {
  const px = base.x + off.dx, py = base.y + off.dy, d = Math.hypot(me.x - px, me.y - py); if (d <= TOUT_STOP) return false;
  const s = Math.min(TOUT_SPEED * Math.min(ms, 100) / 1000, d - TOUT_STOP), dx = off.dx + (me.x - px) / d * s, dy = off.dy + (me.y - py) / d * s;
  if (Math.hypot(dx, dy) > LEASH || !ok({ x: base.x + dx, y: base.y + dy })) return false;
  off.dx = dx; off.dy = dy; return true;
}
/** 제자리로 돌아가기 */
export function comeBack(off: { dx: number; dy: number }, ms: number): boolean {
  const d = Math.hypot(off.dx, off.dy), s = TOUT_SPEED * Math.min(ms, 100) / 1000; if (d < 1) { off.dx = off.dy = 0; return false; }
  const k = Math.max(0, d - s) / d; off.dx *= k; off.dy *= k; return true;
}

/** 혼자 외치는 말과, 다가와 거는 말 */
export const CRY: Record<BarkerMode, string[]> = {
  apply: ['내 물건 팔 사람~!', '입점 신청 받아요!', '천막 자리 아직 있어요!'],
  full: ['이번 주는 마감이요~!', '세 자리 다 찼어요!', '금요일에 구경 와요!'],
  soon: ['오늘 저녁 6시예요!', '야시장 열려요~!', '이따 꼭 와요!'],
  open: ['골라요 골라~!', '야시장 열렸어요!', '오늘은 반값!'],
};
export const TOUT: Record<BarkerMode, string[]> = {
  apply: ['거기 학생! 내가 만든 옷이랑 탈것 팔아 볼래요?', '손재주 좋게 생겼네! 신청서 한 장 써 봐요.', '잠깐만요! 이번 주 천막 자리 아직 있어요.'],
  full: ['아이고, 이번 주 자리는 다 찼어요!', '다음 월요일에 또 받아요. 그림 미리 그려 둬요!', '금요일 저녁 6시에 구경하러 와요!'],
  soon: ['거기 학생! 오늘 저녁 6시에 야시장 열어요!', '이따 저녁에 시간 있어요? 야시장 구경 와요!', '발자국 좀 모아 놨어요? 저녁 6시예요!'],
  open: ['거기 학생! 구경만 하고 가요!', '안 사도 괜찮아요. 눈으로만 보고 가요!', '오늘 자정이면 문 닫아요. 얼른 와요!'],
};
