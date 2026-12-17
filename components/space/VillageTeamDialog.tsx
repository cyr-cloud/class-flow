"use client";

import { useEffect, useRef, useState } from "react";
import type { TeamChange, TeamState } from "@/lib/space/villageTeam";

export default function VillageTeamDialog({ state, busy, loadError, onClose, onAction, onRefresh, onDuel }: {
  state: TeamState | null;
  busy: boolean;
  loadError: string;
  onClose: () => void;
  onAction: (payload: TeamChange) => Promise<void>;
  onRefresh: () => void;
  /** 팀 퀴즈 대결 창 열기(GAME-206) */
  onDuel?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (!dialog.current?.open) dialog.current?.showModal(); }, []);

  async function send(action: TeamChange) {
    setError("");
    try { await onAction(action); setLeaving(false); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "팀 요청을 처리하지 못했어요."); }
  }

  const primary = "rounded-xl bg-mocha px-3 py-2 text-sm font-bold text-paper disabled:opacity-50";
  const secondary = "rounded-xl border border-line px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50";

  return <dialog ref={dialog} aria-labelledby="village-team-title" onClose={onClose}
    onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}
    className="m-auto max-h-[86dvh] w-[min(460px,calc(100%-24px))] overflow-auto rounded-3xl border-0 bg-paper px-5 py-4 text-ink shadow-xl backdrop:bg-ink/55 sm:px-6">
    <header className="mb-4 flex items-center justify-between gap-3">
      <h2 id="village-team-title" className="text-xl font-bold">{state?.team?.name ?? "마을 팀"}</h2>
      <button type="button" aria-label="팀 창 닫기" onClick={() => dialog.current?.close()}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-gardenia">✕</button>
    </header>
    {!state && !loadError && <p role="status" className="py-3 text-sm text-ink-soft">팀 정보를 불러오는 중이에요.</p>}
    {state?.team ? <section aria-label="우리 팀원" className="grid gap-3">
      <ul className="divide-y divide-line rounded-xl border border-line bg-cream px-3">
        {state.team.members.map((member, index) => <li key={index} className="flex items-center justify-between gap-3 py-2.5">
          <span className="break-words">{member.name}{member.me && <small className="ml-1.5 text-ink-soft">나</small>}</span>
          {member.leader && <small className="shrink-0 rounded-full bg-gardenia px-2 py-0.5 font-bold">팀장</small>}
        </li>)}
      </ul>
      {onDuel && <button type="button" className={`${primary} justify-self-start`} onClick={onDuel}>⚔️ 다른 팀과 대결(퀴즈 · 타격)</button>}
      {state.team.mineLeader && <p className="text-sm text-ink-soft">캐릭터를 눌러 새 팀원을 초대할 수 있어요.</p>}
      {leaving ? <div className="flex flex-wrap items-center gap-2">
        <p className="w-full text-sm">팀에서 나갈까요?</p>
        <button type="button" className={secondary} onClick={() => setLeaving(false)}>계속 함께하기</button>
        <button type="button" disabled={busy} className={primary} onClick={() => void send({ action: "leave" })}>팀에서 나가기</button>
      </div> : <button type="button" className={`${secondary} justify-self-start`} onClick={() => setLeaving(true)}>팀 탈퇴</button>}
    </section> : state && <p className="text-sm text-ink-soft">마을에서 다른 캐릭터를 눌러 팀에 초대해 보세요. 상대가 수락하면 팀이 만들어져요.</p>}
    {state && state.incoming.length > 0 && <section className="mt-5 grid gap-2" aria-label="받은 팀 초대">
      <h3 className="text-sm font-bold">받은 초대</h3>
      <ul className="grid gap-2">{state.incoming.map((invite) => <li key={invite.id}
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-cream p-3">
        <p className="text-sm"><b>{invite.name}</b>님의 팀 초대{invite.team && <small className="block text-ink-soft">{invite.team}</small>}</p>
        <div className="flex gap-2">
          <button type="button" disabled={busy} className={secondary} onClick={() => void send({ action: "decline", id: invite.id })}>거절</button>
          <button type="button" disabled={busy} className={primary} onClick={() => void send({ action: "accept", id: invite.id })}>수락</button>
        </div>
      </li>)}</ul>
    </section>}
    {state && state.outgoing.length > 0 && <section className="mt-5 grid gap-2" aria-label="보낸 팀 초대">
      <h3 className="text-sm font-bold">보낸 초대</h3>
      <ul className="grid gap-2">{state.outgoing.map((invite) => <li key={invite.id}
        className="flex items-center justify-between gap-2 rounded-xl bg-cream p-3">
        <p className="text-sm"><b>{invite.name}</b>님 답변 기다리는 중</p>
        <button type="button" disabled={busy} className={secondary} onClick={() => void send({ action: "cancel", id: invite.id })}>초대 취소</button>
      </li>)}</ul>
    </section>}
    {error && <p role="alert" className="mt-4 text-sm text-mocha-deep">{error}</p>}
    {loadError && <div className="mt-4 flex items-center justify-between gap-2">
      <p role="alert" className="text-sm text-mocha-deep">{loadError}</p>
      <button type="button" className={secondary} onClick={onRefresh}>다시 불러오기</button>
    </div>}
  </dialog>;
}
