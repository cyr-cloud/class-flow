"use client";
// 「홈 화면에 추가」(APP-01). 맨 아래 줄에 늘 있고, 휴대폰에서는 첫 화면 같은 곳에 안내 카드를 한 번 띄운다(닫으면 다시 안 뜬다).
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { deviceOs } from "@/lib/auth/inApp";
import { askInstall, closeCard, useCanAsk, useCardClosed, useStandalone } from "@/lib/pwa/store";
import { cardPath, INSTALL_STEPS, installWay } from "@/lib/pwa/way";

export default function InstallApp() {
  const path = usePathname() ?? "", app = useStandalone(), can = useCanAsk(), closed = useCardClosed();
  const [steps, setSteps] = useState<string[] | null>(null), box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!app) return; try { if (sessionStorage.getItem("cf-app-open")) return; sessionStorage.setItem("cf-app-open", "1"); } catch { /* 통계만 한 번 더 간다 */ } track("app_open", { os: deviceOs(navigator.userAgent) }); }, [app]);
  useEffect(() => { if (steps) box.current?.showModal(); }, [steps]);
  if (app || path.startsWith("/space")) return null;
  const add = async () => {
    if (can) { const ok = await askInstall(); track("app_add", { how: "prompt", ok }); if (ok) closeCard(); return; }
    track("app_add", { how: "guide" }); setSteps(INSTALL_STEPS[installWay(navigator.userAgent, navigator.maxTouchPoints)]);
  };
  return <>
    <span className="mx-2">·</span>
    <button type="button" onClick={() => void add()} className="font-semibold text-mocha-deep underline-offset-2 hover:underline">📱 홈 화면에 추가</button>
    {!closed && cardPath(path) && <aside aria-label="홈 화면에 추가 안내" className="fixed inset-x-3 bottom-3 z-40 hidden items-center gap-3 rounded-2xl border border-line-strong bg-paper p-3 text-left text-ink shadow-lg [@media(pointer:coarse)_and_(max-width:820px)]:flex">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/app-192.png" alt="" width={44} height={44} className="h-11 w-11 shrink-0 rounded-xl" />
      <p className="min-w-0 flex-1 text-sm leading-snug"><b className="block">앱처럼 쓰기</b><span className="break-keep text-ink-soft">홈 화면에 추가해 보세요</span></p>
      <button type="button" onClick={() => void add()} className="shrink-0 rounded-full bg-ink px-4 py-2.5 text-sm font-bold text-white">추가</button>
      <button type="button" onClick={closeCard} aria-label="안내 닫기" className="flex h-10 w-8 shrink-0 items-center justify-center text-base text-ink-soft">✕</button>
    </aside>}
    {steps && <dialog ref={box} aria-labelledby="install-title" onClose={() => setSteps(null)} onClick={(e) => { if (e.target === e.currentTarget) box.current?.close(); }} className="m-auto w-[min(440px,calc(100vw-24px))] rounded-2xl border border-line-strong bg-paper p-0 text-left text-ink backdrop:bg-black/50">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3"><h2 id="install-title" className="text-xl font-bold">📱 홈 화면에 추가</h2><button type="button" onClick={() => box.current?.close()} aria-label="닫기" className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg hover:bg-cream">✕</button></div>
        <p className="mt-1 text-[15px] text-ink-soft">한 번 추가하면 주소창 없이 앱처럼 열려요.</p>
        <ol className="mt-4 grid gap-3">{steps.map((s, i) => <li key={s} className="flex gap-3 break-keep text-[15px] leading-relaxed"><span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mocha text-sm font-bold text-white">{i + 1}</span><span>{s}</span></li>)}</ol>
        <p className="mt-4 rounded-xl bg-cream px-3 py-2 text-sm text-ink-soft">처음 열 때 로그인을 한 번 더 해야 할 수 있어요.</p>
      </div>
    </dialog>}
  </>;
}
