"use client";

// 빈칸 놀이터 발자국 표시(PRAC-11): 훈련장과 같은 모양으로 오늘 받은 발자국·맞히면 받을 개수·받은 결과를 보여 준다.
// 계정에 남은 진도(practice_bank_progress)를 이 브라우저 진도에 얹어, 다른 기기에서 푼 문제도 목차에 표시한다(브라우저 진도는 지우지 않는다).

import { useEffect } from "react";
import { markBank } from "@/lib/practice/bankProgress";
import { markPracticeStage } from "@/lib/practice/progress";

export type Fp = { today: number; cap: number; bonus: boolean };
export type FpResult = Fp & { gained: number; already: boolean; order?: boolean };

export function FootprintPill({ fp }: { fp: Fp | null | undefined }) {
  if (!fp || fp.cap <= 0) return null;
  return (
    <p className="rounded-full border border-line bg-cream px-3 py-1 text-xs" title="마을 전체에서 하루에 받을 수 있는 발자국이에요">
      오늘 받은 발자국 <b className="tabular-nums">{fp.today} / {fp.cap}</b>{fp.bonus ? " · 2배" : ""}
    </p>
  );
}

/** 문제 위 안내 한 줄: 맞히면 몇 개, 한도 끝, 마을 회원이 아니면 받는 방법 */
export function rewardText(fp: Fp | null | undefined, base: number, firstTry = false): string | null {
  if (!fp) return null;
  if (fp.cap <= 0) return "마을 회원은 맞히면 발자국을 받아요.";
  if (fp.today >= fp.cap) return "오늘 발자국 한도 끝 · 발자국 없이 계속 풀 수 있어요";
  return `맞히면 발자국 ${Math.min(base * (fp.bonus ? 2 : 1), fp.cap - fp.today)}개${firstTry ? " (처음 한 번에 맞혀야 받아요)" : ""}`;
}

/** 맞힌 뒤 발자국 결과 문장. 마을 회원이 아니거나 DB 함수가 없으면 null */
export function gainedText(r: FpResult | null | undefined, wrongBefore = false): string | null {
  if (!r || r.cap <= 0) return null;
  if (r.gained > 0) return `발자국 ${r.gained}개를 받았어요.`;
  if (r.order === false) return "앞 단계를 먼저 풀어야 발자국을 받아요.";
  if (r.already) return wrongBefore ? "처음에 틀려서 이번엔 발자국이 없어요." : "이미 풀었거나 정답을 본 문제라 발자국은 없어요.";
  return "오늘 발자국 한도를 다 채워서 이번엔 발자국이 없어요.";
}

/** 계정 진도를 이 브라우저 진도에 얹는다. single = 단계가 하나뿐인 문제(고르기·빈칸) */
export function AccountProgressSync({ userId, done, single = [] }: { userId: string; done: { problem: string; stage: number; revealed: boolean }[]; single?: string[] }) {
  useEffect(() => {
    const one = new Set(single);
    for (const d of done) {
      if (one.has(d.problem)) { markBank(userId, d.problem, !d.revealed); continue; }
      if (d.stage < 1 || d.stage > 3) continue;
      markPracticeStage(userId, d.problem, d.stage as 1 | 2 | 3, d.revealed);
      if (d.problem.startsWith("LB-") && d.stage === 3 && !d.revealed) markBank(userId, d.problem, true);
    }
  }, [userId, done, single]);
  return null;
}
