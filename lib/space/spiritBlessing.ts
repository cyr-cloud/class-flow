export const SPIRIT_NAMES = { wood: "나무", fire: "불", earth: "흙", metal: "쇠", water: "물" } as const;
export type Spirit = keyof typeof SPIRIT_NAMES;
export const spiritImage = (spirit: Spirit) => `/media/spirit-workshop/${spirit}.webp`;
export const isSpirit = (value: unknown): value is Spirit => typeof value === "string" && Object.hasOwn(SPIRIT_NAMES, value);

export interface SpiritOffer {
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
