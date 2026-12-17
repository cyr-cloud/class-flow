"use client";

// 소원 분수 · 오늘의 운세 (GAME-98, 2026-12-05 사용자 「분수대로 만들어」).
// 광장 아래 분수대를 누르면 열린다. 먼저 동전이 퐁 빠지는 2초 영상(힉스필드 Kling 3.0, 2026-12-05 사용자 「앞 1초 자르고 붙여」)을 보여 주고 운세를 연다.
// 미리 써 둔 문구에서 회원·날짜로 골라서, 같은 날에는 늘 같은 운세가 나온다.

import { useEffect, useRef, useState } from "react";
import type { Fortune } from "@/lib/space/fortune";

export default function FortuneDialog({ image, onClose }: { image?: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [fortune, setFortune] = useState<Fortune | null>(null);
  const [error, setError] = useState("");
  // 동전 영상: 움직임 줄이기를 켠 사람에게는 보여 주지 않는다. 창은 누른 뒤에만 그려지므로 처음 값에서 바로 읽는다
  const [coin, setCoin] = useState(() => typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    ref.current?.showModal();
    fetch("/api/space/fortune", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then(async (r) => { const d = await r.json().catch(() => null); if (!r.ok) throw new Error(d?.message ?? "운세를 불러오지 못했어요."); setFortune(d.fortune as Fortune); })
      .catch((e: Error) => setError(e.message));
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()} aria-labelledby="fortune-title"
      className="m-auto max-h-[88dvh] w-[min(var(--space-dialog-w),calc(100vw-24px))] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#dcefee] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중앙 광장</p>
          <h2 id="fortune-title" className="mt-1 text-2xl font-bold">⛲ 소원 분수 · 오늘의 운세</h2>
          <p className="mt-1 text-sm text-ink-soft">동전 하나 퐁! 하루에 한 번 바뀌어요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div className="space-y-3 px-6 py-5 text-sm" aria-live="polite">
        {coin ? (
          <div className="grid justify-items-center gap-2">
            <video src="/media/fountain-coin.mp4" poster={image} autoPlay muted playsInline preload="auto" aria-label="분수에 동전을 던지는 영상" onEnded={() => setCoin(false)} onError={() => setCoin(false)} className="h-44 w-44 rounded-3xl bg-[#dcefee] object-cover" />
            <button type="button" onClick={() => setCoin(false)} className="rounded-full px-3 py-1 text-xs text-mute hover:bg-gardenia">건너뛰기 ›</button>
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/media/fountain-coin-end.jpg" alt="" className="mx-auto h-28 w-28 rounded-3xl object-cover" />
        )}
        {!coin && error && <p role="alert" className="text-mocha-deep">{error}</p>}
        {!coin && !fortune && !error && <p className="text-center text-mute">물결 속에서 운세를 건지는 중…</p>}
        {!coin && fortune && (
          <>
            <p className="text-center text-2xl tracking-widest text-[#d99a1e]" aria-label={`별 ${fortune.stars}개`}>{"★".repeat(fortune.stars)}<span className="text-line-strong">{"★".repeat(5 - fortune.stars)}</span></p>
            <section className="rounded-2xl bg-cream px-4 py-3">
              <b className="block text-xs text-mocha-deep">총운</b>
              <p className="mt-1 text-base leading-relaxed">{fortune.total}</p>
            </section>
            <section className="rounded-2xl bg-[#eef6e8] px-4 py-3">
              <b className="block text-xs text-mocha-deep">📚 공부운</b>
              <p className="mt-1 leading-relaxed">{fortune.study}</p>
            </section>
            <div className="grid grid-cols-2 gap-2 text-center">
              <p className="rounded-2xl bg-gardenia px-2 py-2.5"><b className="block text-[11px] text-mute">행운의 색</b>{fortune.color}</p>
              <p className="rounded-2xl bg-gardenia px-2 py-2.5"><b className="block text-[11px] text-mute">행운의 숫자</b>{fortune.number}</p>
              <p className="rounded-2xl bg-gardenia px-2 py-2.5"><b className="block text-[11px] text-mute">행운의 장소</b>{fortune.place}</p>
              <p className="rounded-2xl bg-gardenia px-2 py-2.5"><b className="block text-[11px] text-mute">오늘의 한 가지</b>{fortune.tip}</p>
            </div>
          </>
        )}
        <p className="text-center text-xs text-mute">재미로 보는 운세예요. 내일 다시 와 보세요!</p>
      </div>
    </dialog>
  );
}
