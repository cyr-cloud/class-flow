"use client";

// 발표 무대 전광판 (GAME-60). 「같이 듣기」를 누른 사람에게만, 전광판이 화면에 보이는 동안만 유튜브 공식 재생기로 튼다.

import { useEffect, useRef, useState } from "react";
import { BOARD, type ScreenState } from "@/lib/space/screen";
import styles from "./Billboard.module.css";

interface Player { destroy(): void; mute(): void }
interface YT { Player: new (el: HTMLElement, o: object) => Player }
let loading: Promise<YT> | null = null;
function youtube(): Promise<YT> {
  return loading ??= new Promise((done, fail) => {
    const w = window as unknown as { YT?: YT; onYouTubeIframeAPIReady?: () => void };
    if (w.YT?.Player) { done(w.YT); return; }
    w.onYouTubeIframeAPIReady = () => done(w.YT!);
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.onerror = () => { loading = null; fail(Error("load")); };
    document.head.append(s);
  });
}

export default function Billboard({ screen, at, on, onOn, onEnd, onWatch, onAsk }: {
  screen: ScreenState | null; /** 이 상태를 받은 때(performance.now) */ at: number; on: boolean; onOn: (v: boolean) => void; onEnd: (n: number) => void; onWatch: (v: boolean) => void; onAsk: () => void;
}) {
  const box = useRef<HTMLDivElement>(null), slot = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [failed, setFailed] = useState(false);
  const now = screen?.now ?? null, n = now?.n ?? 0, v = now?.v ?? "", start = now ? Math.max(0, Math.round(now.ms / 1000)) : 0;
  const live = useRef({ onEnd, onWatch, start, at });
  useEffect(() => { live.current = { onEnd, onWatch, start, at }; });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let off: ReturnType<typeof setTimeout>;
    const o = new IntersectionObserver(([e]) => {
      clearTimeout(off);
      if (e.intersectionRatio > 0.35) setSeen(true);
      else if (e.intersectionRatio < 0.05) off = setTimeout(() => setSeen(false), 1200);
    }, { threshold: [0, 0.05, 0.35, 0.6] });
    o.observe(el);
    return () => { o.disconnect(); clearTimeout(off); };
  }, []);
  const playing = on && seen && !!v && !failed;
  useEffect(() => {
    if (!playing) return;
    live.current.onWatch(true);
    return () => live.current.onWatch(false);
  }, [playing]);
  useEffect(() => {
    const el = slot.current;
    if (!playing || !el) return;
    let alive = true, player: Player | null = null;
    youtube().then((yt) => {
      if (!alive) return;
      const into = document.createElement("div");
      el.append(into);
      const { start: from, at: got } = live.current;
      player = new yt.Player(into, {
        host: "https://www.youtube-nocookie.com", videoId: v, width: "100%", height: "100%",
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: from + Math.round((performance.now() - got) / 1000), origin: location.origin },
        events: {
          onStateChange: (e: { data: number }) => { if (e.data === 0) live.current.onEnd(n); },
          // 지워졌거나 여기서 틀 수 없는 영상이면 넘긴다
          onError: () => setTimeout(() => live.current.onEnd(n), 5000),
        },
      });
    }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; player?.destroy(); el.replaceChildren(); };
  }, [playing, v, n]);
  // 재생 화면을 누른 뒤에도 방향키로 걸을 수 있게 초점을 되돌린다
  useEffect(() => {
    const back = () => { if (document.activeElement instanceof HTMLIFrameElement) { document.activeElement.blur(); window.focus(); } };
    const el = box.current;
    el?.addEventListener("mouseleave", back);
    return () => el?.removeEventListener("mouseleave", back);
  }, []);
  return (
    <div ref={box} className={styles.board} style={{ left: BOARD.x - BOARD.w / 2, top: BOARD.y - BOARD.h / 2, width: BOARD.w }} onPointerDown={(e) => e.stopPropagation()}>
      <div className={styles.view} style={{ height: BOARD.h }}>
        {playing ? <div ref={slot} className={styles.slot} /> : (
          <button type="button" tabIndex={-1} disabled={!now} onClick={() => { setFailed(false); onOn(true); }}>
            <span aria-hidden="true">{now ? "▶" : "🎵"}</span>
            {failed ? "불러오지 못했어요. 다시 누르기" : now ? "같이 듣기" : "신청곡을 기다려요"}
          </button>
        )}
      </div>
      <div className={styles.caption}>
        <p title={now?.title}>{now ? `♪ ${now.title}` : "전광판 앞에서 유튜브 링크를 신청해 보세요"}</p>
        {on && now && <button type="button" tabIndex={-1} aria-label="전광판 끄기" onClick={() => onOn(false)}>🔇</button>}
        <button type="button" tabIndex={-1} onClick={onAsk}>신청곡{screen?.queue.length ? ` ${screen.queue.length}` : ""}</button>
      </div>
    </div>
  );
}
