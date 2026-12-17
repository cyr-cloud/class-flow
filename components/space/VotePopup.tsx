"use client";

// 마을에 들어오면 한 번 뜨는 의상 인기투표 창(GAME-110, 2026-12-07 사용자 「캐릭터 화면 밑에 올려봣자 아무도 안볼듯?
// 차라리 마을에 접속했을때 한번 뜨고 다시 보지 않기 누르는게 나을듯?」).
// 투표 기간(매달 1~15일, 한국 시간)에만, 페이지를 열 때 한 번. 「다시 보지 않기」는 그달 투표에만 적용된다(다음 달 새 투표는 다시 뜬다).

import Link from "next/link";
import { useRef } from "react";
import CostumeVote from "@/components/characters/CostumeVote";
import { hideVote, markVoteShown } from "@/lib/space/votePopup";

export { shouldShowVote } from "@/lib/space/votePopup";

export default function VotePopup({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = (el: HTMLDialogElement | null) => { ref.current = el; if (el && !el.open) { markVoteShown(); el.showModal(); } };
  const close = () => ref.current?.close();
  const hide = () => { hideVote(); close(); };
  return (
    <dialog ref={open} onClose={onClose} onClick={(e) => { if (e.target === ref.current) close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="vote-title"
      className="m-auto max-h-[90dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-y-auto rounded-3xl border-0 bg-cream p-0 text-ink shadow-xl backdrop:bg-ink/60">
      <div className="px-5 pb-2 pt-5 sm:px-7">
        <CostumeVote bare />
      </div>
      <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-cream px-5 py-3 sm:px-7">
        <p className="mr-auto text-xs text-mute">닫아도 <Link href="/me/characters" className="font-bold text-mocha-deep underline underline-offset-2">내 캐릭터</Link> 화면 맨 아래에서 언제든 다시 투표할 수 있어요.</p>
        <button type="button" onClick={hide} className="rounded-full px-4 py-2.5 text-sm font-bold text-ink-soft underline-offset-4 hover:underline">이번 달 다시 보지 않기</button>
        <button type="button" autoFocus onClick={close} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-mocha-deep">닫기</button>
      </div>
    </dialog>
  );
}
