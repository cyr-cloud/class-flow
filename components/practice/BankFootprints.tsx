"use client";

// 배움 오솔길 발자국 표시(PRAC-11): 훈련장과 같은 모양으로 오늘 받은 발자국·맞히면 받을 개수·받은 결과를 보여 준다.
// 계정에 남은 진도(practice_bank_progress)를 이 브라우저 진도에 얹어, 다른 기기에서 푼 문제도 목차에 표시한다(브라우저 진도는 지우지 않는다).

import { useEffect } from "react";
import { markBank } from "@/lib/practice/bankProgress";
import { markPracticeStage } from "@/lib/practice/progress";
import { bonusFor, rewardOf, type RewardKind, type StageEarn } from "@/lib/practice/reward";

export type Fp = { today: number; cap: number; bonus: boolean };
export type FpResult = Fp & { gained: number; already: boolean; order?: boolean };

export function FootprintPill({ fp, train = false }: { fp: Fp | null | undefined; train?: boolean }) {
  if (!fp || fp.cap <= 0) return null;
  return (
    <p className="rounded-full border border-line bg-cream px-3 py-1 text-xs" title="마을 전체에서 하루에 받을 수 있는 발자국이에요">
      오늘 받은 발자국 <b className="tabular-nums">{fp.today} / {fp.cap}</b>{bonusFor(fp, train) ? " · 훈련 문제 2배" : ""}
    </p>
  );
}

/** 문제 위 안내 한 줄: 맞히면 몇 개, 한도 끝, 마을 회원이 아니면 받는 방법 */
export function rewardText(fp: Fp | null | undefined, base: number, firstTry = false, train = false): string | null {
  if (!fp) return null;
  if (fp.cap <= 0) return "마을 회원은 맞히면 발자국을 받아요.";
  if (fp.today >= fp.cap) return "오늘 발자국 한도 끝 · 발자국 없이 계속 풀 수 있어요";
  return `맞히면 발자국 ${Math.min(base * (bonusFor(fp, train) ? 2 : 1), fp.cap - fp.today)}개${firstTry ? " (처음 한 번에 맞혀야 받아요)" : ""}`;
}

/** 맞힌 뒤 발자국 결과 문장. 마을 회원이 아니거나 DB 함수가 없으면 null */
export function gainedText(r: FpResult | null | undefined, wrongBefore = false): string | null {
  if (!r || r.cap <= 0) return null;
  if (r.gained > 0) return `발자국 ${r.gained}개를 받았어요.`;
  if (r.order === false) return "앞 단계를 먼저 풀어야 발자국을 받아요.";
  if (r.already) return wrongBefore ? "첫 시도에만 지급해서 이번엔 0이에요." : "이미 받았거나 정답을 본 단계라 이번엔 0이에요.";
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

// ── 문제마다 받을 발자국(PRAC-18, 2026-12-14 사용자 「각 문제마다 몇 발자국을 주는 건지 정확히 표시해주면 좋겠어」) ──
// 숫자는 lib/practice/reward.ts 한 곳에서 계산한다(DB 규칙과 같은 값).

/** 제목 아래 한 줄: 이 문제로 받을 발자국. 단계마다 받음·정답 봄·첫 시도 0을 함께 보여 준다 */
export function RewardBox({ kind, earn, fp, firstTry = false, train = false }: { kind: RewardKind; earn: StageEarn; fp: Fp | null | undefined; firstTry?: boolean; train?: boolean }) {
  // 2026-12-14 사용자 「위쪽에 박스로 보여주는게 낫지않나」: 제목 영역 오른쪽(좁은 화면은 제목 아래) 테두리 박스 하나에
  // 이 문제 발자국(단계마다 칸)과 오늘 받은 발자국을 묶는다. 예전 「오늘 받은 발자국」 알약 자리
  const r = rewardOf(kind, earn, fp, train);
  if (!r || !fp) return null;
  const box = "w-full shrink-0 rounded-2xl border-2 px-4 py-3 sm:w-auto sm:min-w-[15rem] sm:max-w-sm";
  if (!r.eligible) {
    return (
      <section aria-label="이 문제 발자국" className={`${box} border-line bg-cream`}>
        <p className="text-xs font-semibold text-ink-soft">이 문제 발자국</p>
        <p className="mt-1 text-sm font-semibold text-ink">마을 회원은 맞히면 발자국을 받아요</p>
        <p className="mt-0.5 text-xs text-mute">받을 수 있었던 발자국 <b className="tabular-nums text-ink-soft">{r.total}개</b></p>
      </section>
    );
  }
  const single = kind === "single";
  const s1 = r.stages[0];
  return (
    <section aria-label="이 문제 발자국" className={`${box} border-mocha/40 bg-mocha-tint`}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-semibold text-mocha-deep">이 문제 발자국{r.bonus && <span className="ml-1.5 rounded-full bg-paper px-1.5 py-0.5 text-[11px]" title="대표 캐릭터가 중세 왕국 캐릭터면 파이썬 훈련 문제 발자국이 2배예요">2배 적용</span>}</p>
        <p className="text-2xl font-bold tabular-nums text-ink">
          {single ? (s1.state && s1.state !== "solved" ? 0 : s1.amount) : r.total}<span className="ml-0.5 text-sm font-semibold text-mute">개{single ? "" : " 합계"}</span>
        </p>
      </div>
      {single ? (
        s1.state && s1.state !== "solved"
          ? <p className="mt-1 text-xs font-semibold text-ink-soft">{s1.label}</p>
          : firstTry && <p className="mt-1 text-xs text-ink-soft">고르기는 처음 한 번에 맞혀야 받아요</p>
      ) : (
        <ul className="mt-2 grid grid-cols-3 gap-1.5">
          {r.stages.map((s) => {
            const open = !s.state || s.state === "solved";
            return (
              <li key={s.stage} className={`rounded-lg border px-2 py-1 text-center ${open ? "border-mocha/40 bg-paper" : "border-line bg-cream"}`}>
                <p className="text-[11px] text-mute">{s.stage}단계</p>
                <p className={`tabular-nums ${open ? "text-base font-bold text-mocha-deep" : "text-sm font-bold text-mute line-through"}`}>{s.amount}</p>
                {!open && <p className="text-[10px] leading-tight text-ink-soft">{s.state === "got" ? "받음" : s.label}</p>}
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-2 border-t border-mocha/20 pt-1.5 text-[11px] text-ink-soft" title="마을 전체에서 하루에 받을 수 있는 발자국이에요">
        오늘 받은 발자국 <b className="tabular-nums text-ink">{fp.today} / {fp.cap}</b>
        {r.capped && <span className="block text-mocha-deep">오늘 한도로 지금은 {r.capLeft}개까지만 받아요</span>}
      </p>
    </section>
  );
}

/** 목차·과목 카드용 작은 표시: 남은 발자국 / 전체 */
export function RewardLeft({ v, className = "" }: { v: { left: number; total: number } | null | undefined; className?: string }) {
  if (!v || !v.total) return null;
  return (
    <span className={`shrink-0 text-[11px] tabular-nums text-mute ${className}`} title={`받을 수 있는 발자국 ${v.left}개 남음 (전체 ${v.total}개)`}>
      <span className="sr-only">발자국 </span>{v.left}/{v.total}
    </span>
  );
}
