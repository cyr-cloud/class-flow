"use client";

// 빈 노점의 「입점 신청」 안내(GAME-309, 2026-12-29 사용자 「비어있는 노점에는 큼지막하게 입점신청 적어놔 사용법 잘 알려주고」).
// 신청을 받는 기능은 아직 없다: 만들면 STALL_APPLY_OPEN과 함께 아래 단추를 신청 창으로 잇는다.
import { useEffect, useRef } from "react";

const STEPS: { icon: string; title: string; text: string }[] = [
  { icon: "🎨", title: "그림 준비하기", text: "내가 직접 그린 옷이나 탈것 그림 한 장이면 돼요. 옷은 어느 캐릭터의 옷인지도 골라요." },
  { icon: "🏷️", title: "브랜드 이름 정하기", text: "2~12자로 지어요. 로고는 있으면 넣고, 없어도 괜찮아요. 천막 간판과 물건에 「만든 사람」으로 나와요." },
  { icon: "📮", title: "월~목요일에 신청하기", text: "선생님이 그림을 확인하고, 뽑힌 세 명이 그 주말의 천막 주인이 돼요." },
  { icon: "🏮", title: "금 · 토 · 일 저녁에 팔기", text: "저녁 6시부터 자정까지 예약을 받아요. 옷은 발자국 50개, 탈것은 150개예요. 팔린 값의 절반이 내 발자국이 돼요." },
  { icon: "🎁", title: "한 주 뒤 월요일에 받기", text: "한 명이라도 사면 걷고 앉고 춤추는 모습까지 만들어서 나와 산 사람에게 보내요. 만든 사람은 공짜예요." },
];

export default function StallApplyDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="apply-title"
      className="m-auto max-h-[88dvh] w-[min(560px,calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-[#1b1836] p-0 text-white shadow-xl [word-break:keep-all] backdrop:bg-ink/60">
      <div className="flex items-start justify-between gap-3 px-6 pb-3 pt-6">
        <div>
          <p className="text-xs font-bold text-[#7df0dc]">골목 마을 야시장 · 빈 노점</p>
          <h2 id="apply-title" className="mt-1 text-2xl font-bold">🙋 여기서 내 물건 팔기</h2>
          <p className="mt-1 text-sm text-white/80">내가 그린 옷과 탈것을 내 브랜드로 팔 수 있어요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-white/15">✕</button>
      </div>
      <ol className="space-y-2.5 px-6">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-2xl border border-[#ff8fc4]/50 bg-white/5 p-3.5">
            <span aria-hidden="true" className="text-3xl leading-none">{s.icon}</span>
            <div><b className="text-base"><span className="text-[#7df0dc]">{i + 1}.</span> {s.title}</b><p className="mt-0.5 text-sm leading-relaxed text-white/80">{s.text}</p></div>
          </li>
        ))}
      </ol>
      <p className="mx-6 mt-3 text-sm leading-relaxed text-white/75">⚠️ 다른 사람의 캐릭터나 그림을 따라 그린 것, 실제 사람 얼굴 사진은 팔 수 없어요.</p>
      <div className="px-6 pb-6 pt-4">
        <p className="rounded-full bg-white/15 px-4 py-3 text-center text-base font-bold">신청은 곧 열려요. 그림부터 그려 두세요!</p>
      </div>
    </dialog>
  );
}
