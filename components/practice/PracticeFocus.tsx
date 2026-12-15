"use client";

// 배움 오솔길 집중 타이머(PRAC-25, 2026-12-15 사용자 「프롬프트 문제 화면에는 왜 집중 타이머가 없어?」).
// 훈련장(/space/train)의 집중 타이머와 같은 동작·같은 기록(lib/space/useFocusTimer.ts → 명예의 전당 집중왕).
//  - app/practice/layout.tsx에 한 번 붙어 있어서 문제·이론 쪽을 넘겨도 타이머가 끊기지 않는다
//  - 보이는 자리는 공통 틀(PracticeLayout)의 위치 표시 줄 오른쪽 칸(#practice-focus-slot). 본문을 밀지 않는다
//  - 그 칸이 없는 화면(첫 화면·오답 노트)에서는 집중 중일 때만 오른쪽 아래 작은 알약으로 보인다
//  - 마을 회원이 아니면 기록 없이 타이머만 돈다(기록 API가 마을 회원만 받는다)

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { clock } from "@/lib/space/focusNow";
import { useFocusTimer } from "@/lib/space/useFocusTimer";
import { FOCUS_SLOT } from "@/lib/practice/focusSlot";

const btn = "rounded-full border border-line-strong bg-paper px-3 py-1 text-xs font-medium text-ink-soft hover:border-mocha hover:text-mocha";

export default function PracticeFocus({ record }: { record: boolean }) {
  const { now, left, note, start, stop, clearNote } = useFocusTimer({ record });
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  // 문제를 넘기면 칸이 새로 그려진다 — 새 칸을 찾아 옮겨 붙는다(타이머 상태는 여기 그대로)
  useEffect(() => {
    const find = () => setSlot(document.getElementById(FOCUS_SLOT));
    const first = requestAnimationFrame(find);
    const watch = new MutationObserver(find);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => { cancelAnimationFrame(first); watch.disconnect(); };
  }, []);

  // 알림은 잠깐만
  useEffect(() => {
    if (!note) return;
    const id = window.setTimeout(clearNote, 6000);
    return () => window.clearTimeout(id);
  }, [note, clearNote]);

  const hint = record ? "명예의 전당 집중왕 시간에 쌓여요" : "마을 회원이 되면 명예의 전당 집중왕 시간에 쌓여요. 지금은 타이머만 돌아요";
  const noteText = note === "done" ? "집중을 마쳤어요. 수고했어요." : note === "fail" ? "집중 시간을 적지 못했어요. 타이머는 그대로 써도 돼요." : "";

  const view = (
    <div className="flex flex-wrap items-center justify-end gap-2 text-sm" aria-live="polite">
      {noteText && <span role="status" className="text-xs text-ink-soft">{noteText}</span>}
      {now ? (
        <>
          <span className="text-xs font-semibold text-ink-soft" title={now.from === "village" ? "마을 탭에서 기록하고 있어요. 끝내려면 마을에서 일어나세요" : hint}>
            {now.from === "village" ? "마을에서 집중 중" : "집중 중"}
          </span>
          <span className="rounded-full bg-ink px-3 py-1 font-mono text-sm tabular-nums text-white" aria-label={`남은 시간 ${clock(left)}`}>{clock(left)}</span>
          {now.from === "train" && <button type="button" onClick={stop} className={btn}>끝내기</button>}
        </>
      ) : (
        <>
          <span className="eyebrow text-mute" title={hint}>집중 타이머</span>
          <button type="button" onClick={() => void start(25)} className={btn}>25분</button>
          <button type="button" onClick={() => void start(50)} className={btn}>50분</button>
        </>
      )}
    </div>
  );

  if (slot) return createPortal(view, slot);
  if (!now) return null;
  return <div className="fixed bottom-4 right-4 z-40 rounded-full border border-line bg-paper/95 px-3 py-2 shadow-sm">{view}</div>;
}
