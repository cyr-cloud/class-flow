// 골목 가게 꼬마 여덟 명(GAME-301, 2026-12-29 사용자 「꼬마로 그리되 크리에이터 스튜디오처럼 눈을 점모양으로」 · 「가게마다도 문제있자나, 그걸 인물한테 달아주면 되지」 · 「웃거나 뛰거나」).
// 고를 수 있는 캐릭터와 헷갈리지 않게 점 눈으로 그렸다. 가게 앞길을 뛰다가 멈춰 웃고, 말을 걸면 그 가게 문제 창이 열린다.
// 자리는 고양이(cats.ts)처럼 시각으로 계산해서 서버 없이도 모두의 화면에서 같다. 내가 다가가면 내 화면에서만 멈추고, 떠나면 조금 빨리 뛰어 제 시각을 따라잡는다.
import type { GolmokShopId } from './golmok.ts';

interface Stop { x: number; y: number; /** 멈춰 웃는 초. 0이면 지나간다 */ rest?: number }
/** 그림 줄: 옆으로 뛰기 · 앞으로 뛰기 · 뒤로 뛰기 · 웃기 */
export type KidPose = 'side' | 'front' | 'back' | 'laugh';
export const KID_ROW: Record<KidPose, number> = { side: 0, front: 1, back: 2, laugh: 3 };
export interface Kid { id: GolmokShopId; name: string; hello: string; path: Stop[]; /** 출발을 서로 어긋나게(초) */ offset: number; x: number; y: number; pose: KidPose; left: boolean }
export const KID_SPEED = 190;
/** 이 안으로 다가가면 멈춰 서고, E로 말을 걸 수 있다 */
export const KID_NEAR = 120;

/** 네모 길: 왼쪽 위에서 웃고, 오른쪽 아래에서 한 번 더 웃는다 */
const loop = (left: number, right: number, top: number, bottom: number, rest: [number, number]): Stop[] =>
  [{ x: left, y: top, rest: rest[0] }, { x: right, y: top }, { x: right, y: bottom, rest: rest[1] }, { x: left, y: bottom }];
const kid = (id: GolmokShopId, name: string, hello: string, offset: number, path: Stop[]): Kid => ({ id, name, hello, offset, path, x: path[0].x, y: path[0].y, pose: 'laugh', left: false });
export const KIDS: Kid[] = [
  kid('bakery', '빵집 꼬마', '빵이 몇 개 필요한지 같이 세어 볼래?', 0, loop(560, 980, 1000, 1230, [5, 4])),
  kid('cafe', '카페 꼬마', '주문이 밀렸어! 같이 찾아 줄래?', 3, loop(1300, 1760, 1200, 1410, [4, 5])),
  kid('flower', '꽃집 꼬마', '어떤 그래프가 어울릴까?', 7, loop(3060, 3480, 980, 1230, [6, 4])),
  kid('book', '서점 꼬마', '장부에서 책 찾는 거 도와줄래?', 2, loop(3700, 4240, 1160, 1370, [5, 5])),
  kid('food', '식당 꼬마', '주문표랑 재료표를 이어 보자!', 9, loop(4390, 4640, 1210, 1440, [5, 6])),
  kid('garage', '정비소 꼬마', '이상한 기록을 찾아볼래?', 5, loop(800, 1250, 2190, 2430, [4, 5])),
  kid('detective', '탐정 꼬마', '쉿, 단서를 찾는 중이야!', 11, loop(3290, 3640, 2190, 2430, [6, 4])),
  kid('puzzle', '퍼즐 카페 꼬마', '쿼리 조각을 맞춰 볼래?', 4, loop(3900, 4290, 2190, 2420, [5, 4])),
];

interface Leg { until: number; from: Stop; to: Stop; rest: boolean }
const PLAN = new Map<string, Leg[]>();
function plan(k: Kid): Leg[] {
  let legs = PLAN.get(k.id);
  if (!legs) {
    legs = []; let t = 0;
    for (const [i, from] of k.path.entries()) {
      const to = k.path[(i + 1) % k.path.length];
      if (from.rest) legs.push({ until: t += from.rest * 1000, from, to, rest: true });
      legs.push({ until: t += Math.hypot(to.x - from.x, to.y - from.y) / KID_SPEED * 1000, from, to, rest: false });
    }
    PLAN.set(k.id, legs);
  }
  return legs;
}
/** 그 시각에 꼬마가 있는 자리와 동작 */
export function kidAt(k: Kid, now: number): { x: number; y: number; pose: KidPose; left: boolean } {
  const legs = plan(k), all = legs[legs.length - 1].until, t = (((now + k.offset * 1000) % all) + all) % all;
  const i = legs.findIndex((l) => t < l.until), l = legs[i], start = i ? legs[i - 1].until : 0, f = (t - start) / (l.until - start);
  if (l.rest) return { x: l.from.x, y: l.from.y, pose: 'laugh', left: false };
  const dx = l.to.x - l.from.x, dy = l.to.y - l.from.y, side = Math.abs(dx) >= Math.abs(dy);
  return { x: l.from.x + dx * f, y: l.from.y + dy * f, pose: side ? 'side' : dy > 0 ? 'front' : 'back', left: side && dx < 0 };
}

const lag = new Map<string, number>();
let last = 0;
/** 꼬마들의 지금 자리를 KIDS에 적는다(말 걸기 거리도 이 값을 쓴다). busy = 지금 문제를 내는 꼬마, near = 내가 가까이 간 꼬마 */
export function moveKids(now: number, busy?: string | null, near?: string | null): void {
  const dt = last && now - last < 1000 ? now - last : 0;
  last = now;
  for (const k of KIDS) {
    const stay = k.id === busy || k.id === near;
    // 멈춘 동안 늦어진 만큼은 절반 더 빨리 뛰어 따라잡는다
    const late = Math.max(0, (lag.get(k.id) ?? 0) + (stay ? dt : -dt / 2));
    lag.set(k.id, late);
    const p = kidAt(k, now - late);
    k.x = Math.round(p.x); k.y = Math.round(p.y); k.left = !stay && p.left; k.pose = stay ? 'laugh' : p.pose;
  }
}
/** 내 곁에 있는 꼬마 */
export const nearKid = (p: { x: number; y: number }): Kid | null => {
  let best: Kid | null = null, d = KID_NEAR;
  for (const k of KIDS) { const e = Math.hypot(p.x - k.x, p.y - k.y); if (e < d) { best = k; d = e; } }
  return best;
};
