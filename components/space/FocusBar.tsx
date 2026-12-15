"use client";

// 훈련장 집중 타이머(GAME-155, 2026-12-11 사용자 「파이썬 훈련장처럼 별도의 페이지에서 문제를 풀때도 집중 모드」 「타이머 켜놓고 공부할수 있도록」
// → 「기록만 연결」). 마을 집중과 같은 기록(/api/space/focus → 명예의 전당 집중왕)에 쌓인다. 주제는 코딩.
//  - 마을(다른 탭)에서 이미 집중 중이면 그 남은 시간을 보여 주기만 한다 — 기록은 마을이 하고 있다(두 번 세지 않게)
//  - 아니면 여기서 25분·50분을 시작한다. 시간이 다 되거나 「끝내기」·탭 닫기·페이지 떠나기에서 끝낸다

import { clock } from "@/lib/space/focusNow";
import { useFocusTimer } from "@/lib/space/useFocusTimer";

// 동작은 lib/space/useFocusTimer.ts(배움 오솔길 문제 화면과 함께 쓴다, PRAC-25). 이 파일은 훈련장 화면만
const NOTE = { "": "", done: "집중을 마쳤어요. 수고했어요! 🎉", fail: "집중 시간을 적지 못했어요. 타이머는 그대로 써도 돼요." } as const;

export default function FocusBar() {
  const { now, left, note: code, start, stop } = useFocusTimer();
  const note = NOTE[code];
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-line bg-paper px-4 py-3 text-sm" aria-live="polite">
      {now ? (
        <>
          <span className="font-semibold">📖 {now.from === "village" ? "마을에서 집중 중" : "코딩 집중 중"}</span>
          <span className="font-mono text-lg tabular-nums" aria-label={`남은 시간 ${clock(left)}`}>{clock(left)}</span>
          <span className="text-xs text-mute">{now.from === "village" ? "마을 탭에서 기록하고 있어요. 끝내려면 마을에서 일어나세요" : "명예의 전당 집중왕 시간에 쌓여요"}</span>
          {now.from === "train" && <button type="button" onClick={stop} className="ml-auto rounded-full border border-line-strong px-3.5 py-1.5 text-sm hover:border-mocha hover:text-mocha">집중 끝내기</button>}
        </>
      ) : (
        <>
          <span className="font-semibold">📖 집중하기</span>
          <span className="text-xs text-mute">타이머를 켜고 풀면 마을 집중처럼 명예의 전당 집중왕 시간에 쌓여요</span>
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => void start(25)} className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-white hover:bg-mocha-deep">25분 시작</button>
            <button type="button" onClick={() => void start(50)} className="rounded-full bg-ink px-3.5 py-1.5 text-sm font-medium text-white hover:bg-mocha-deep">50분 시작</button>
          </span>
        </>
      )}
      {note && <p role="status" className="w-full text-xs text-ink-soft">{note}</p>}
    </div>
  );
}
