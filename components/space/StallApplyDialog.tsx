"use client";

// 빈 노점의 「입점 신청」 안내(GAME-309, 2026-12-29 사용자 「비어있는 노점에는 큼지막하게 입점신청 적어놔 사용법 잘 알려주고」).
// 신청이 열렸으면(DB stall_open) 아래에 신청서와 내 신청 목록이 나오고, 아니면 「곧 열려요」만 보인다
import { useEffect, useRef, useState } from "react";
import { stallFull, stallNext, type StallBoard } from "@/lib/space/stallModel";
import StallForm from "./StallForm";
import { askStall } from "./stallClient";

const STEPS: { icon: string; title: string; text: string }[] = [
  { icon: "🎨", title: "그림 준비하기", text: "옷, 탈것, 꾸미기를 마음대로 섞어서 세 개를 한 세트로 내요. 직접 그리거나 GPT로 만든 그림을 하나씩 첨부하고, 옷은 입을 캐릭터를 골라요." },
  { icon: "🏷️", title: "브랜드 이름 정하기", text: "2~12자로 지어요. 로고는 있으면 넣고, 없어도 괜찮아요. 천막 간판과 물건에 「만든 사람」으로 나와요." },
  { icon: "📮", title: "월~목요일에 신청하기", text: "선생님이 그림을 확인하고, 뽑힌 세 명이 그 주말의 천막 주인이 돼요." },
  { icon: "🏮", title: "금, 토, 일 저녁에 팔기", text: "저녁 6시부터 자정까지 예약을 받아요. 친구들이 마음에 드는 것만 골라 사요. 상점 정가의 반값이라 옷은 100개에서 50개, 탈것은 500개에서 250개, 꾸미기는 30개에서 15개예요. 팔린 값의 절반이 내 발자국이 돼요." },
  { icon: "🎁", title: "한 주 뒤 월요일에 받기", text: "하나라도 팔리면 세 개를 모두 만들고, 나도 세 개를 공짜로 받아요. 하나도 안 팔리면 만들지 않고, 나도 받지 못해요." },
];

// 예시 그림(2026-12-29 사용자 「예시 그림을 보여줘야할거같아」 「그리거나 혹은 직접 GPT로 생성해서 첨부하게」): 낸 그림 → 완성된 물건
const SAMPLES = [
  { name: "옷", from: "/space/apply/costume-sketch.webp", to: "/space/apply/costume-done.webp", tip: "서 있는 앞모습, 머리부터 신발까지",
    ask: "귀여운 2등신 캐릭터가 [입히고 싶은 옷 설명]을 입고 서 있는 앞모습을 그려 줘. 머리부터 신발까지 다 보이게 한 명만, 배경은 흰색, 글자는 넣지 마. 이미 있는 유명한 캐릭터와 닮지 않게 해 줘." },
  { name: "탈것", from: "/space/apply/ride-sketch.webp", to: "/space/ride/cloud.webp", tip: "오른쪽을 보는 옆모습, 앉을 자리가 보이게",
    ask: "귀여운 만화 그림체로 [타고 싶은 것 설명] 탈것을 그려 줘. 오른쪽을 보는 옆모습이고, 한 명이 앉을 자리가 위에 보이게. 탄 사람은 그리지 말고, 배경은 흰색, 글자와 상표는 넣지 마." },
  { name: "꾸미기", from: "/space/apply/deco-sketch.webp", to: "/space/deco/hat-candy.webp", tip: "머리나 얼굴에 붙이는 소품 하나, 앞모습",
    ask: "귀여운 만화 그림체로 머리나 얼굴에 붙이는 [소품 설명] 하나를 앞에서 본 모습으로 그려 줘. 사람은 그리지 말고 소품만, 배경은 흰색, 글자와 상표는 넣지 마." },
];

export default function StallApplyDialog({ onClose, onBoard }: { onClose: () => void; onBoard?: (b: StallBoard | null) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState<string | null>(null);
  /** undefined 확인 중, null 아직 안 열림 */
  const [board, setBoard] = useState<StallBoard | null | undefined>(undefined), [bad, setBad] = useState("");
  useEffect(() => { ref.current?.showModal(); askStall({}).then((d) => setBoard(d.board)).catch((e: Error) => { setBad(e.message); setBoard(null); }); }, []);
  const copy = async (s: (typeof SAMPLES)[number]) => { try { await navigator.clipboard.writeText(s.ask); setCopied(s.name); } catch { setCopied(null); } };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="apply-title"
      className="m-auto max-h-[88dvh] w-[min(720px,calc(100vw-24px))] overflow-auto [scrollbar-color:#7d74a6_#1b1836] rounded-3xl border-0 bg-[#1b1836] p-0 text-white shadow-xl [word-break:keep-all] backdrop:bg-ink/60">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-[#1b1836] px-6 pb-3 pt-6">
        <div>
          <p className="text-xs font-bold text-[#7df0dc]">야시장 입점 신청</p>
          <h2 id="apply-title" className="mt-1 text-2xl font-bold">🙋 여기서 내 물건 팔기</h2>
          <p className="mt-1 text-sm text-white/80">내가 만든 옷, 탈것, 꾸미기를 내 브랜드로 팔 수 있어요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-white/15">✕</button>
      </div>
      {board?.applyWeek && board.left !== undefined && <p role="status" className={`mx-6 mb-3 rounded-2xl px-4 py-3 text-center font-bold ${stallFull(board) ? "bg-white/15" : "bg-[#ffcf5a] text-[#3b1a10]"}`}>{stallFull(board) ? <>이번 주 신청은 마감됐어요. 천막 세 자리가 다 찼어요.<small className="mt-0.5 block font-normal">다음 신청은 {stallNext(board.applyWeek)} 월요일에 열려요.</small></> : <>이번 주 천막 세 자리 중 {board.left}자리가 남았어요.{!!board.waiting && <small className="mt-0.5 block font-normal">선생님이 확인하고 있는 신청이 {board.waiting}개 있어요.</small>}</>}</p>}
      <div className="mx-6 mb-3 rounded-2xl bg-white p-4 text-ink">
        <b>이런 그림을 내면 이렇게 만들어져요</b>
        <ul className="mt-2 grid gap-3 sm:grid-cols-3">
          {SAMPLES.map((s) => (
            <li key={s.name} className="rounded-xl border border-line bg-white p-3 text-center">
              <div className="flex items-center justify-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.from} alt={`${s.name} 예시: 낸 그림`} className="h-28 w-[42%] object-contain" />
                <span aria-hidden="true" className="text-xl font-black text-mocha">→</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.to} alt={`${s.name} 예시: 완성된 물건`} className="h-28 w-[42%] object-contain" />
              </div>
              <b className="mt-1 block text-sm">{s.name}</b><p className="text-xs text-ink-soft">{s.tip}</p>
              <details className="mt-2 rounded-lg bg-cream p-2 text-left text-xs">
                <summary className="cursor-pointer font-bold text-mocha-deep">GPT로 만들 때 쓸 요청문</summary>
                <p className="mt-1.5 leading-relaxed text-ink-soft">{s.ask}</p>
                <button type="button" onClick={() => void copy(s)} className="mt-2 w-full rounded-full bg-mocha py-2 font-bold text-paper">{copied === s.name ? "복사했어요!" : "요청문 복사"}</button>
              </details>
            </li>
          ))}
        </ul>
      </div>
      <ol className="space-y-2.5 px-6">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-3 rounded-2xl border border-[#ff8fc4]/50 bg-white/5 p-3.5">
            <span aria-hidden="true" className="text-3xl leading-none">{s.icon}</span>
            <div><b className="text-base"><span className="text-[#7df0dc]">{i + 1}.</span> {s.title}</b><p className="mt-0.5 text-sm leading-relaxed text-white/80">{s.text}</p></div>
          </li>
        ))}
      </ol>
      <p className="mx-6 mt-3 text-sm leading-relaxed text-white/75">⚠️ 이미 있는 캐릭터나 상표, 다른 사람의 그림을 따라 한 것과 실제 사람 얼굴은 팔 수 없어요. GPT로 만든 그림도 똑같아요.</p>
      {board ? <StallForm key={board.applied.length} board={board} onBoard={(b) => { setBoard(b); onBoard?.(b); }} /> : <div className="px-6 pb-6 pt-4">
        <p role={bad ? "alert" : undefined} className="rounded-full bg-white/15 px-4 py-3 text-center text-base font-bold">{bad || (board === undefined ? "신청할 수 있는지 확인하는 중…" : "신청은 곧 열려요. 그림부터 준비해 두세요!")}</p>
      </div>}
    </dialog>
  );
}
