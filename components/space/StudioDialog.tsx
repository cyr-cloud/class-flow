"use client";

// 크리에이터 스튜디오 방 창(GAME-215). 로비 PD 데스크 · 촬영 세트장 · 편집실 · AI 갤러리를 E로 열면 뜬다.
// 지금은 뼈대: 방마다 무엇을 하는 곳인지만 보여 준다. 방 기능(오늘 촬영 · 편집실 문제 · 주제전)은 DB가 생기면 이 창 안에 채운다.

import { useEffect, useRef } from "react";
import type { CreatorStand } from "@/lib/space/creator";

const ROOMS: Record<CreatorStand, { title: string; lead: string; lines: string[] }> = {
  pd: { title: "🎬 PD 데스크 · 오늘 촬영", lead: "하루에 미션 하나. 하면 내 채널 구독자가 올라요.", lines: ["월 · 수 · 금: 편집실 취업 연습", "화 · 목: 촬영 세트장 놀이", "주말: AI 그림 주제전 출품 · 투표"] },
  set: { title: "📸 촬영 세트장", lead: "세트 · 자세 · 소품을 골라 캐릭터 화보를 찍어요.", lines: ["찍은 화보는 프로필 사진과 마을 사진관에 걸 수 있어요."] },
  edit: { title: "✂️ 편집실", lead: "신인 캐릭터의 자소서 · 포트폴리오를 고쳐 주는 곳이에요. 내 이력은 쓰지 않아요.", lines: ["둘 중 고르기 · 문장 자르기 · 순서 놓기 · 고칠 곳 찾기", "문제를 풀면 한 줄 요령이 PD 수첩에 쌓여요."] },
  aigallery: { title: "🖼️ AI 갤러리 · 이번 주 주제전", lead: "주제에 맞춰 AI로 그린 그림을 프롬프트와 함께 걸어요.", lines: ["월~금 출품 · 주말 투표 · 월요일 발표", "투표는 누가 올렸는지 가리고 해요."] },
};

export default function StudioDialog({ kind, onClose }: { kind: CreatorStand; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const room = ROOMS[kind];
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="studio-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-mocha-tint px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">크리에이터 스튜디오 · 테스트 중</p>
          <h2 id="studio-title" className="mt-1 text-2xl font-bold">{room.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{room.lead}</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-2 px-6 py-5 text-sm">
        {room.lines.map((l) => <p key={l} className="text-ink-soft">· {l}</p>)}
        <p className="pt-2 text-xs text-mute">아직 준비 중이에요. 곧 여기서 바로 할 수 있어요.</p>
      </div>
    </dialog>
  );
}
