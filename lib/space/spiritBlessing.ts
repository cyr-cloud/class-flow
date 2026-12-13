export const SPIRIT_NAMES = { wood: "나무", fire: "불", earth: "흙", metal: "쇠", water: "물" } as const;
export type Spirit = keyof typeof SPIRIT_NAMES;
export const spiritImage = (spirit: Spirit) => `/media/spirit-workshop/${spirit}.webp`;
export const isSpirit = (value: unknown): value is Spirit => typeof value === "string" && Object.hasOwn(SPIRIT_NAMES, value);

export const SPIRIT_EFFECTS: Record<Spirit, { own: string; share: string }> = {
  wood: { own: "하루 한 번, 일일 의뢰 보상에 발자국 3개를 더 받아요.", share: "1시간 안에 받는 다음 일일 의뢰 보상에 발자국 3개를 더 받아요." },
  fire: { own: "동행하는 동안 지상 이동 속도가 10% 빨라져요.", share: "30분 동안 지상 이동 속도가 10% 빨라져요." },
  earth: { own: "하루 첫 발자국 상점 구매에 판매가에서 5% 더 할인받아요.", share: "1시간 안의 다음 발자국 상점 구매 한 번에 5% 추가 할인을 받아요." },
  metal: { own: "객관식 퀴즈의 오답 보기를 하나 지워요. 하루 최대 3번 쓸 수 있어요.", share: "1시간 안에 객관식 퀴즈의 오답 보기를 하나 지울 수 있어요." },
  water: { own: "하루 한 번, 틀린 퀴즈 한 문제를 다시 풀어요.", share: "1시간 안에 틀린 퀴즈 한 문제를 다시 풀 기회가 생겨요." },
};

export interface SpiritOffer {
  preview?: Spirit;
  element: Spirit | null;
  revision: number;
  balance: number;
  firstCost: number;
  changeCost: number;
}

export async function spiritOffer(purchase?: { element: Spirit; revision: number }): Promise<SpiritOffer> {
  const response = await fetch("/api/space/spirit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(purchase ? { do: "buy", ...purchase } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? "정령 공방을 불러오지 못했어요.");
  return data.offer;
}
