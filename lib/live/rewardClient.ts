"use client";
// 실시간 수업 발자국 받기 (CLS-45). 서버가 정답·제출을 다시 확인하므로 여기서는 부르기만 한다.
// 같은 문항·실습은 이 탭에서 한 번만 부른다(서버·DB도 한 번만 준다).
import { liveClient, responderId } from "./client";
import { footprintsChanged } from "@/lib/footprints/changed";

export const REWARD_EVENT = "classflow:live-reward";
export interface RewardNotice { paid: number; what: string }

const asked = new Set<string>();

export async function claimLiveReward(sessionId: string, ask: { kind: "quiz"; itemId: string } | { kind: "lab"; slideNo: number }) {
  const key = `${liveClient(sessionId).snapshot().session.periodId ?? sessionId}:${ask.kind === "quiz" ? `q:${ask.itemId}` : `lab:${ask.slideNo}`}`;
  if (asked.has(key)) return;
  asked.add(key);
  try {
    const res = await fetch(`/api/live/${encodeURIComponent(sessionId)}/reward`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-responder-id": responderId() },
      body: JSON.stringify(ask),
    });
    const body = (await res.json()) as { paid?: number; reason?: string };
    // 아직 자격이 없으면(정답 공개 전 등) 다음에 다시 부를 수 있게 한다
    if (body.reason === "not_yet" || body.reason === "error") asked.delete(key);
    const paid = Number(body.paid) || 0;
    if (paid > 0) {
      footprintsChanged();
      window.dispatchEvent(new CustomEvent<RewardNotice>(REWARD_EVENT, { detail: { paid, what: ask.kind === "quiz" ? "퀴즈 정답" : "실습 참여" } }));
    }
  } catch {
    asked.delete(key);
  }
}
