"use client";

// 존에 들어올 때 보여 주는 소개 영상 창 (2026-12-05 사용자 「이미 존이 열린 사람들은 오피스 존 입장할때 틀어주구
// 다시 보지 않기 누르면 담부터 안열리게」). 오피스는 처음부터 열려 있어 「존이 열렸어요」 창이 뜨지 않으므로,
// 오피스에 들어올 때마다(한 번 들어온 페이지에서는 한 번만) 영상을 틀고, 「다시 보지 않기」를 누르면 이 브라우저에서는 다시 띄우지 않는다.

import { useEffect, useRef, useState } from "react";
import { ZONE_INFO } from "@/components/ZoneOpenDialog";

const key = (zone: string) => `classflow-zone-intro-hide:${zone}`;
const seen = new Set<string>();

/** 이 존에 소개 영상이 있는지(다시 보기 버튼). 다시 보지 않기를 눌렀어도 버튼으로는 언제든 볼 수 있다 */
export const hasIntro = (zone: string) => !!ZONE_INFO[zone]?.video;

/** 이 존 소개 영상을 지금 띄워야 하는지: 영상이 있고, 다시 보지 않기를 누르지 않았고, 이 페이지에서 아직 안 틀었을 때 */
export function shouldShowIntro(zone: string) {
  if (!ZONE_INFO[zone]?.video || seen.has(zone)) return false;
  try { return localStorage.getItem(key(zone)) !== "1"; } catch { return true; }
}

export default function ZoneIntroDialog({ zone, onClose }: { zone: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [failed, setFailed] = useState(false);
  const v = ZONE_INFO[zone]?.video;
  useEffect(() => {
    seen.add(zone);
    if (!ref.current?.open) ref.current?.showModal();
    // 소리 있는 자동 재생을 브라우저가 막으면 소리를 끄고 튼다(아래 안내로 켤 수 있다)
    clip.current?.play().catch(() => { const c = clip.current; if (!c) return; c.muted = true; setMuted(true); void c.play().catch(() => undefined); });
  }, [zone]);
  if (!v) return null;
  const close = () => ref.current?.close();
  const hide = () => { try { localStorage.setItem(key(zone), "1"); } catch { /* 저장 못 해도 이번엔 닫는다 */ } close(); };
  return (
    <dialog ref={ref} onClose={() => { clip.current?.pause(); onClose(); }} onClick={(e) => { if (e.target === ref.current) close(); }} aria-labelledby="zone-intro-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[94dvh] overflow-y-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/70">
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-4">
        <h2 id="zone-intro-title" className="break-keep text-lg font-black">{ZONE_INFO[zone].icon} {v.title}</h2>
        <span className="break-keep text-xs text-ink-soft">{v.length}, AI로 만든 영상, 목소리, 노래</span>
      </div>
      <div className="relative px-5">
        <video ref={clip} src={v.src} poster={v.poster} controls playsInline preload="auto" aria-label={`${v.title} 영상`} onError={() => setFailed(true)} onEnded={close}
          className="aspect-video w-full rounded-2xl bg-black object-contain" />
        {muted && (
          <button type="button" onClick={() => { const c = clip.current; if (c) { c.muted = false; void c.play().catch(() => undefined); } setMuted(false); }}
            className="absolute left-8 top-3 rounded-full bg-ink/85 px-3 py-1.5 text-xs font-bold text-white">🔇 눌러서 소리 켜기</button>
        )}
        {failed && <p role="alert" className="mt-2 text-xs">영상을 불러오지 못했어요. 닫고 다음에 다시 볼 수 있어요.</p>}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 p-5">
        <button type="button" onClick={hide} className="rounded-full px-4 py-2.5 text-sm font-bold text-ink-soft underline-offset-4 hover:underline">다시 보지 않기</button>
        <button type="button" autoFocus onClick={close} className="rounded-full bg-ink px-5 py-2.5 text-sm font-bold text-white hover:bg-mocha-deep">닫기</button>
      </div>
    </dialog>
  );
}
