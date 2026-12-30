// 실시간 수업 발자국 (CLS-45, 2026-12-07 사용자 「퀴즈 맞추는거 실습참여하는거」 발자국 지급).
// 정답·응답·결과물은 클래스플로우 서버의 수업 상태에만 있으므로, 여기서 확인한 뒤 서명하고
// DB 함수 claim_class_reward가 같은 비밀값으로 서명을 다시 확인해 장부에 넣는다(퀴즈 정답 10 · 실습 결과 20).
// 'server-only'를 붙이지 않은 건 node 테스트에서 바로 부르려고다. 화면 코드에서는 부르지 않는다.
import { createHash, createHmac } from "node:crypto";

export type RewardAsk = { kind: "quiz"; itemId: string } | { kind: "lab"; slideNo: number };

interface SlideLike { slideNo: number; kind: string; items: { id: string; answers: number[] }[] }
interface StateLike {
  session: { currentSlide: number; revealAnswer: boolean };
  deck?: { slides: SlideLike[] } | null;
  responses: { itemId: string; responderId: string; choiceIndex: number; choiceIndices?: number[]; review?: boolean }[];
  posts: { slideNo: number; ownerId: string }[];
}

/** 받을 자격이 있으면 장부 ref(q:문항 · lab:장 번호), 아니면 null */
export function rewardRef(state: StateLike, responderId: string, ask: RewardAsk): string | null {
  if (!responderId) return null;
  if (ask.kind === "quiz") {
    if (typeof ask.itemId !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(ask.itemId)) return null;
    const slide = state.deck?.slides.find((s) => s.items.some((i) => i.id === ask.itemId));
    const item = slide?.items.find((i) => i.id === ask.itemId);
    // 정답 공개 뒤, 지금 보고 있는 장에서만(공개 전에 정답을 알 수 없게)
    if (!slide || !item || item.answers.length === 0) return null;
    if (!state.session.revealAnswer || slide.slideNo !== state.session.currentSlide) return null;
    const mine = state.responses.find((r) => r.itemId === item.id && r.responderId === responderId);
    // 복습 화면에서 낸 답은 발자국을 주지 않는다(CLS-91) — 정답을 본 뒤 고를 수 있다
    if (!mine || mine.review) return null;
    const picked = [...(mine.choiceIndices ?? [mine.choiceIndex])].sort((a, b) => a - b);
    const answers = [...item.answers].sort((a, b) => a - b);
    return picked.length === answers.length && picked.every((v, i) => v === answers[i]) ? `q:${item.id}` : null;
  }
  if (!Number.isInteger(ask.slideNo) || ask.slideNo < 1 || ask.slideNo > 9999) return null;
  const slide = state.deck?.slides.find((s) => s.slideNo === ask.slideNo);
  if (!slide || slide.kind !== "lab") return null;
  return state.posts.some((p) => p.slideNo === ask.slideNo && p.ownerId === responderId) ? `lab:${ask.slideNo}` : null;
}

/**
 * 섹션마다 장부 이름을 다르게(CLS-137) — 섹션 1과 섹션 2의 5번 장 실습이 같은 것으로 세어지지 않게.
 * DB가 받는 모양(q:글자 40자 안, lab:숫자 네 자리 안)을 지킨다. 섹션 1(0)는 예전 이름 그대로
 */
export function periodRef(ref: string, period: number): string {
  if (!period) return ref;
  if (ref.startsWith("lab:")) {
    const no = Number(ref.slice(4));
    return no < 1000 ? `lab:${period * 1000 + no}` : ref;
  }
  return `q:p${period}_${createHash("sha256").update(ref).digest("hex").slice(0, 24)}`;
}

/** DB claim_class_reward가 확인하는 서명(hex) */
export function signReward(secret: string, userId: string, sessionId: string, ref: string) {
  return createHmac("sha256", secret).update(`${userId}:${sessionId}:${ref}`).digest("hex");
}
