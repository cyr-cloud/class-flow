"use client";

// 움직이는 교안 한 장을 슬라이드 자리에 띄운다 (CLS-44).
// 교안은 /lectures/<이름>/index.html 을 iframe으로 열고, 몇 번째 장·단계인지는 postMessage로 맞춘다.
// 화면 비율은 늘 16:9로 잡아 강사·학생 화면에서 판서 좌표가 같은 자리에 오게 한다.

import { useCallback, useEffect, useRef, useState } from "react";
import type { WebDeck } from "@/lib/lecture/webDeck";

export default function WebDeckFrame({
  deck,
  page,
  step,
  fit,
  interactive,
  onSize,
  onKey,
}: {
  deck: WebDeck;
  page: number;
  step: number;
  fit: "width" | "contain";
  /** 강사만 true — 교안을 눌러 넘길 수 있다. 학생은 보기만 */
  interactive: boolean;
  onSize: (w: number, h: number) => void;
  onKey?: (dir: number) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  // 처음 연 장으로 시작하고, 그다음부터는 메시지로만 넘긴다(주소를 바꾸면 새로 불러와 애니메이션이 끊긴다)
  const [src] = useState(() => `${deck.url}index.html?live=1#${page}`);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const measure = () => {
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      const w = fit === "contain" && ch > 0 ? Math.min(cw, (ch * 16) / 9) : cw;
      setBox((prev) => (Math.abs(prev.w - w) < 0.5 ? prev : { w, h: (w * 9) / 16 }));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  useEffect(() => { if (box.w > 0) onSize(box.w, box.h); }, [box, onSize]);

  const send = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "cf-goto", slide: page, step }, window.location.origin);
  }, [page, step]);

  useEffect(send, [send]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frameRef.current?.contentWindow) return;
      const data = event.data as { type?: string; dir?: number } | null;
      if (data?.type === "cf-ready") send();
      if (data?.type === "cf-key" && interactive && (data.dir === 1 || data.dir === -1)) onKey?.(data.dir);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [interactive, onKey, send]);

  return (
    <div ref={wrapRef} className={fit === "contain" ? "flex h-full w-full items-center justify-center" : "flex w-full justify-center"}>
      <div
        className="overflow-hidden rounded-lg bg-[#0b0d12]"
        style={box.w > 0 ? { width: box.w, height: box.h } : { width: "100%", aspectRatio: "16 / 9" }}
      >
        <iframe
          ref={frameRef}
          src={src}
          title={`${deck.title} · ${page}장`}
          onLoad={send}
          className={`block h-full w-full border-0 ${interactive ? "" : "pointer-events-none"}`}
          // 같은 사이트의 교안만 띄운다(주소 검사: lib/lecture/webDeck.ts). 영상·전체화면용으로 허용만 최소로
          allow="autoplay; fullscreen"
        />
      </div>
    </div>
  );
}
