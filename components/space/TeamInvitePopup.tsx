"use client";

// 팀 초대를 받으면 화면 가운데에 크게 띄운다 (2026-12-18 사용자 「팀초대가 너무 작게 뜬대, 이거 가운데에 크게 뜨게 해줘야할듯」).
// 전에는 왼쪽 팀 카드의 작은 「초대 N」 표시뿐이라 못 보고 지나쳤다. 「나중에」를 누르면 그 초대는 다시 띄우지 않고 팀 카드에만 남는다.
// 받은 초대는 팀 상태를 8초마다 새로 읽을 때 들어오므로(useVillageTeam) 새로 부르는 요청은 없다.

import { useEffect, useRef, useState } from "react";
import { useTabAlert } from "./useTabAlert";
import type { TeamChange, TeamInvite } from "@/lib/space/villageTeam";

export default function TeamInvitePopup({ invite, more, busy, onAction, onLater }: {
  invite: TeamInvite;
  /** 이 초대 말고도 기다리는 초대 수 */
  more: number;
  busy: boolean;
  onAction: (payload: TeamChange) => Promise<void>;
  onLater: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  useTabAlert(`👥 ${invite.name}님의 팀 초대`);
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  async function send(action: TeamChange) {
    setError("");
    try { await onAction(action); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "팀 초대를 처리하지 못했어요."); }
  }

  return <dialog ref={dialog} aria-labelledby="team-invite-title" onClose={onLater}
    onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
    className="m-auto w-[min(420px,calc(100%-24px))] rounded-3xl border-0 bg-paper px-6 py-7 text-center text-ink shadow-xl backdrop:bg-ink/55">
    <p className="text-5xl" aria-hidden="true">👥</p>
    <p className="eyebrow mt-3 text-mocha-deep">팀 초대가 왔어요</p>
    <h2 id="team-invite-title" className="mt-2 break-words text-2xl font-bold leading-snug">
      <b className="text-mocha-deep">{invite.name}</b>님이<br />{invite.team ? <>「{invite.team}」 팀에 </> : "팀에 "}초대했어요
    </h2>
    <p className="mt-3 text-sm text-ink-soft">수락하면 같은 팀이 되어 팀 퀴즈 대결 · 동굴 보스에 함께 나가요.</p>
    {more > 0 && <p className="mt-1 text-sm text-ink-soft">기다리는 초대가 {more}건 더 있어요.</p>}
    {error && <p role="alert" className="mt-3 text-sm text-mocha-deep">{error}</p>}
    <div className="mt-6 grid grid-cols-2 gap-2">
      <button type="button" disabled={busy} onClick={() => void send({ action: "decline", id: invite.id })}
        className="rounded-2xl border border-line px-4 py-3 text-base font-semibold disabled:opacity-50">거절</button>
      <button type="button" disabled={busy} onClick={() => void send({ action: "accept", id: invite.id })}
        className="rounded-2xl bg-mocha px-4 py-3 text-base font-bold text-paper disabled:opacity-50">수락</button>
    </div>
    <button type="button" onClick={() => dialog.current?.close()} className="mt-3 text-sm text-ink-soft underline underline-offset-4">나중에 (팀 카드에서 볼 수 있어요)</button>
  </dialog>;
}
