"use client";
// 실시간 수업 발자국 (CLS-45). 정답이 공개되면 내가 답한 문항을 서버에 맡겨 확인받고,
// 받은 발자국은 화면 아래에 잠깐 띄운다. 로그인하지 않았거나 정식 수업이 아니면 조용히 넘어간다.
import { useEffect, useState } from "react";
import type { DeckSlide, QuizResponse } from "@/lib/types";
import { responderId } from "@/lib/live/client";
import { claimLiveReward, REWARD_EVENT, type RewardNotice } from "@/lib/live/rewardClient";

export default function LiveReward({ sessionId, slide, responses, reveal }: {
  sessionId: string;
  slide: DeckSlide | null;
  responses: QuizResponse[];
  reveal: boolean;
}) {
  const [notice, setNotice] = useState<RewardNotice | null>(null);

  useEffect(() => {
    if (!reveal || !slide) return;
    const me = responderId();
    for (const item of slide.items) {
      if (responses.some((r) => r.itemId === item.id && r.responderId === me)) claimLiveReward(sessionId, { kind: "quiz", itemId: item.id });
    }
  }, [reveal, slide, responses, sessionId]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const on = (e: Event) => {
      setNotice((e as CustomEvent<RewardNotice>).detail);
      clearTimeout(timer);
      timer = setTimeout(() => setNotice(null), 3500);
    };
    window.addEventListener(REWARD_EVENT, on);
    return () => { window.removeEventListener(REWARD_EVENT, on); clearTimeout(timer); };
  }, []);

  if (!notice) return null;
  return (
    <div role="status" className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lg">
      🐾 {notice.what} · 발자국 +{notice.paid}
    </div>
  );
}
