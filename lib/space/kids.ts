// 골목 가게 꼬마 여덟 명(GAME-301, 2026-12-29 사용자 「꼬마로 그리되 크리에이터 스튜디오처럼 눈을 점모양으로」 · 「가게마다도 문제있자나, 그걸 인물한테 달아주면 되지」).
// 고를 수 있는 캐릭터와 헷갈리지 않게 점 눈으로 그렸다. 말을 걸면 그 가게 문제 창이 열린다.
// 같은 날 「고양이가 돌아다니는데 꼬마도 돌아다니니까 정신사납다, 꼬마는 서있게 하자」 → 가게 문 옆에 서서 가끔 웃고 손을 흔든다.
import { GOLMOK_SHOPS, type GolmokShopId } from './golmok.ts';

export interface Kid { id: GolmokShopId; name: string; hello: string; /** 웃는 때를 서로 어긋나게(초) */ offset: number; x: number; y: number }
/** 이 안으로 다가가면 웃으며 말을 걸고, E로 문제를 열 수 있다 */
export const KID_NEAR = 120;
/** 그림 한 장(4칸 × 4줄)에서 서서 웃는 줄. 칸: 가만히 · 웃기 · 입 가리고 웃기 · 손 흔들기 (위 세 줄은 뛰는 그림, 지금은 안 쓴다) */
export const KID_ROW = 3;
export const kidPosition = (cell: number) => `${cell * 100 / 3}% ${KID_ROW * 100 / 3}%`;

const kid = (id: GolmokShopId, name: string, hello: string, offset: number, dx = -125, dy = 40): Kid => ({ id, name, hello, offset, x: GOLMOK_SHOPS[id].x + dx, y: GOLMOK_SHOPS[id].y + dy });
// 카페 · 서점 · 식당은 문 앞에 야외 테이블이 있어 그 뒤에 서면 가려진다. 테이블 앞쪽 길에 세운다
export const KIDS: Kid[] = [
  kid('bakery', '빵집 꼬마', '빵이 몇 개 필요한지 같이 세어 볼래?', 0),
  kid('cafe', '카페 꼬마', '주문이 밀렸어! 같이 찾아 줄래?', 3, -140, 285),
  kid('flower', '꽃집 꼬마', '어떤 그래프가 어울릴까?', 7),
  kid('book', '서점 꼬마', '장부에서 책 찾는 거 도와줄래?', 2, 0, 285),
  kid('food', '식당 꼬마', '주문표랑 재료표를 이어 보자!', 9, -140, 285),
  kid('garage', '정비소 꼬마', '이상한 기록을 찾아볼래?', 5),
  kid('detective', '탐정 꼬마', '쉿, 단서를 찾는 중이야!', 11, 125),
  kid('puzzle', '퍼즐 카페 꼬마', '쿼리 조각을 맞춰 볼래?', 4),
];

/** 12초에 한 번, 2초 남짓만 웃고 손을 흔든다. 내가 다가가면 계속 웃는다 */
export function kidCell(k: Kid, now: number, near: boolean): number {
  const t = (now / 1000 + k.offset) % 12;
  if (near) return 1 + (Math.floor(now / 600) % 2) * 2;
  return t < 0.8 ? 1 : t < 1.6 ? 2 : t < 2.4 ? 3 : 0;
}
/** 내 곁에 있는 꼬마 */
export const nearKid = (p: { x: number; y: number }): Kid | null => {
  let best: Kid | null = null, d = KID_NEAR;
  for (const k of KIDS) { const e = Math.hypot(p.x - k.x, p.y - k.y); if (e < d) { best = k; d = e; } }
  return best;
};
