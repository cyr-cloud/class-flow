"use client";

// 존이 열렸을 때 알리는 창 (2026-12-03 사용자 「존이 열릴 때도 캐릭터 획득처럼 별도의 모달창 … 중세왕국 존이 열렸습니다!」).
// 그 컬렉션 캐릭터를 처음 얻어 마을 공간이 열리면 상단 바(HeaderFootprints)가 한 번 띄운다.

import Link from "next/link";
import { useEffect, useRef } from "react";

export const ZONE_INFO: Record<string, { icon: string; name: string; how: string; what: string }> = {
  office: { icon: "🏢", name: "오피스", how: "마을 오른쪽 오피스 건물 문으로 들어가거나, 마을 위 「마을 ▾」에서 바로 갈 수 있어요.", what: "책상에 앉아 집중하고, 강아지 직원들이 마케팅 퀴즈를 내요. 오피스 캐릭터로 맞히면 발자국 2배!" },
  medieval: { icon: "🏰", name: "중세 왕국", how: "마을 맨 아래 가운데 돌 아치 문으로 내려가거나, 마을 위 「마을 ▾」에서 바로 갈 수 있어요.", what: "성·도서관·훈련장·주점이 있고, 고양이들이 Python 퀴즈를 내요. 중세 왕국 캐릭터로 맞히면 발자국 2배!" },
};

export default function ZoneOpenDialog({ zone, onClose }: { zone: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const z = ZONE_INFO[zone];
  if (!z) return null;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="zone-open-title"
      className="m-auto w-[min(440px,calc(100vw-24px))] overflow-hidden rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/60">
      <div className="relative bg-mocha-tint px-6 pb-6 pt-7 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {["🎉", "✨", "🗝️", "⭐", "🎊", "✨"].map((e, i) => (
            <span key={i} className="absolute text-2xl motion-safe:animate-bounce" style={{ left: `${8 + i * 16}%`, top: `${i % 2 ? 14 : 4}%`, animationDelay: `${i * 0.15}s` }}>{e}</span>
          ))}
        </div>
        <span aria-hidden="true" className="relative block text-6xl motion-safe:animate-[pulse_1.6s_ease-in-out_2]">{z.icon}</span>
        <p className="relative mt-2 text-sm font-bold text-mocha-deep">새 존이 열렸어요!</p>
        <h2 id="zone-open-title" className="relative mt-1 text-3xl font-black">{z.name} 존이 열렸어요!</h2>
      </div>
      <div className="grid gap-2 px-6 pt-5 text-sm leading-relaxed text-ink-soft">
        <p>{z.what}</p>
        <p className="rounded-2xl bg-cream p-3 font-semibold text-ink">{z.how}</p>
      </div>
      <div className="flex gap-2 p-6">
        <Link href="/space" onClick={() => ref.current?.close()} className="flex-1 rounded-full bg-ink px-4 py-3 text-center text-sm font-bold text-white hover:bg-mocha-deep">마을로 가기</Link>
        <button type="button" autoFocus onClick={() => ref.current?.close()} className="rounded-full bg-gardenia px-5 py-3 text-sm font-bold text-ink">닫기</button>
      </div>
    </dialog>
  );
}
