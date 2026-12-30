// 학생 천막(GAME-309) 요청. 마을과 신청 창, 예약 창이 함께 쓴다
import type { StallBoard, StallBrand } from "@/lib/space/stallModel";

export async function askStall<T = { board: StallBoard | null; brand?: StallBrand }>(body: object | FormData): Promise<T> {
  const form = body instanceof FormData;
  const r = await fetch("/api/space/stall", { method: "POST", ...(form ? { body } : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}
