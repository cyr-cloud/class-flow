export const SPIRIT_NAMES = { wood: "나무", fire: "불", earth: "흙", metal: "쇠", water: "물" } as const;
export type Spirit = keyof typeof SPIRIT_NAMES;
export const spiritImage = (spirit: Spirit) => `/media/spirit-workshop/${spirit}.webp`;
export const isSpirit = (value: unknown): value is Spirit => typeof value === "string" && Object.hasOwn(SPIRIT_NAMES, value);

// GAME-166h (2026-12-13 사용자 결정): 나눠준 가호는 가진 가호와 효과가 똑같고 1시간만 간다.
// 그래서 효과 문구는 하나만 두고, 나눔 문구는 거기서 만든다. 횟수 제한은 없다(퀴즈·집중 수가 한도).
export const SPIRIT_EFFECTS: Record<Spirit, string> = {
  wood: "모든 존의 일일 NPC 퀴즈 정답마다 발자국을 1개 더 받아요.",
  fire: "땅 위에서 걷고 달리는 속도가 10% 빨라져요.",
  earth: "집중을 끝까지 하면 발자국을 더 받아요. 25분은 1개, 50분은 2개예요.",
  metal: "객관식 퀴즈마다 오답 보기 하나를 지워 줘요.",
  water: "퀴즈를 틀리면 그 문제를 한 번 다시 풀 수 있어요. 다시 맞히면 보상은 그대로예요.",
};
export const SHARE_HOURS = 1;
export const SHARE_PER_DAY = 3;
export const shareEffect = (spirit: Spirit) => `${SHARE_HOURS}시간 동안 · ${SPIRIT_EFFECTS[spirit]}`;

/** 불의 가호: 땅 위 걸음·달리기 배율. 마을 서버의 이동 한도도 이만큼 여유를 둔다 */
export const FIRE_SPEED = 1.1;

export interface ReceivedSpirit { element: Spirit; expiresAt: string; from: string }

export interface SpiritOffer {
  preview?: Spirit;
  element: Spirit | null;
  revision: number;
  balance: number;
  firstCost: number;
  changeCost: number;
  /** 다른 사람에게 받아 아직 남은 가호 */
  received?: ReceivedSpirit[];
  /** 오늘 더 나눠줄 수 있는 사람 수 */
  shareLeft?: number;
}

/** 지금 효과가 있는 가호(가진 것 + 아직 남은 받은 것). 같은 가호는 한 번만 */
export function activeSpirits(offer: SpiritOffer | null, now: number): Spirit[] {
  const out = new Set<Spirit>();
  const own = offer?.preview ?? offer?.element;
  if (own) out.add(own);
  for (const r of offer?.received ?? []) if (isSpirit(r.element) && Date.parse(r.expiresAt) > now) out.add(r.element);
  return [...out];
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

async function sharePost<T>(body: Record<string, unknown>): Promise<T> {
  const response = await fetch("/api/space/spirit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const data = await response?.json().catch(() => null);
  if (!response?.ok) throw new Error(typeof data?.message === "string" ? data.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return data.share as T;
}

/** 나눔 번호 만들기 → 마을 서버로 상대에게만 전한다 */
export const createShare = () => sharePost<{ id: string; element: Spirit; left: number }>({ do: "share" });
/** 받은 번호로 가호 받기 */
export const takeShare = (id: string) => sharePost<{ ok: boolean; reason?: string; element?: Spirit; expiresAt?: string }>({ do: "take", id });
/** 보낸 나눔이 어떻게 됐나 */
export const shareState = (id: string) => sharePost<{ state: "open" | "done" | "closed"; reason: string | null; left: number }>({ do: "state", id });
