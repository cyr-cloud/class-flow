"use client";

// 발표 무대 전광판 (GAME-60). 마을에 들어오면 노래가 흐르고(끌 수 있다), 유튜브 공식 재생기 하나가
// 전광판이 보이면 전광판 자리에, 안 보이면 구석 작은 화면에 있다. 유튜브 규정에 따라 재생 중에는 숨기지 않는다(200px 이상).

import { seenRect } from "@/lib/space/zoom";
import { useEffect, useRef, useState } from "react";
import { BOARD, type ScreenState } from "@/lib/space/screen";
import styles from "./Billboard.module.css";

interface Player { destroy(): void; setVolume(v: number): void; unMute(): void }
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

const KEY = "classflow-village-music";
/** 이 브라우저에 기억한 소리: 켬·볼륨. 넓은 화면은 처음부터 켬 */
export function readMusic(): { on: boolean; volume: number } {
  const first = { on: typeof window !== "undefined" && window.innerWidth > 640, volume: 35 };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return v && typeof v.on === "boolean" && Number.isFinite(v.volume) ? { on: v.on, volume: Math.max(0, Math.min(100, v.volume)) } : first;
  } catch { return first; }
}
export function saveMusic(m: { on: boolean; volume: number }) {
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* 이번에만 */ }
}

/** 무대에 놓인 틀. 재생 화면이 올 자리(slot)를 비워 둔다 */
export default function Billboard({ screen, on, slot, onOn, onAsk }: {
  screen: ScreenState | null; on: boolean; slot: React.RefObject<HTMLDivElement | null>; onOn: (v: boolean) => void; onAsk: () => void;
}) {
  const now = screen?.now ?? null;
  return (
    <div className={styles.board} style={{ left: BOARD.x - BOARD.w / 2, top: BOARD.y - BOARD.h / 2, width: BOARD.w, zIndex: BOARD.z }} onPointerDown={(e) => e.stopPropagation()}>
      <div ref={slot} className={styles.view} style={{ height: BOARD.h }}>
        {!(on && now) && (
          <button type="button" tabIndex={-1} disabled={!now} onClick={() => onOn(true)}><span aria-hidden="true">{now ? "▶" : "🎵"}</span>{now ? "노래 켜기" : "신청곡을 기다려요"}</button>
        )}
      </div>
      <div className={styles.caption}>
        <p title={now?.title}>{now ? `♪ ${now.title}` : "전광판 앞에서 유튜브 링크를 신청해 보세요"}</p>
        {on && now && <button type="button" tabIndex={-1} onClick={() => onOn(false)}>✕ 끄기</button>}
        <button type="button" tabIndex={-1} onClick={onAsk}>신청곡{screen?.queue.length ? ` ${screen.queue.length}` : ""}</button>
      </div>
    </div>
  );
}

/** 재생기. 화면에 하나뿐이고 자리만 옮긴다(옮길 때 끊기지 않는다) */
export function ScreenPlayer({ screen, at, volume, slot, onEnd, onWatch, onClose, onBack }: {
  screen: ScreenState | null; /** 이 상태를 받은 때(performance.now) */ at: number; volume: number; slot: React.RefObject<HTMLDivElement | null>; onEnd: (n: number) => void; onWatch: (v: boolean) => void; onClose: () => void;
  /** 있으면 「기본곡으로」 버튼을 보여 준다(메인존: 유튜브 신청곡 → 도파민 클래스, 2026-12-04 사용자 요청) */ onBack?: () => void;
}) {
  const box = useRef<HTMLDivElement>(null), inside = useRef<HTMLDivElement>(null), player = useRef<Player | null>(null);
  // 브라우저는 사람이 한 번 누르거나 친 뒤에야 소리를 허락한다
  const [ready, setReady] = useState(() => typeof navigator !== "undefined" && !!navigator.userActivation?.hasBeenActive);
  const now = screen?.now ?? null, n = now?.n ?? 0, v = now?.v ?? "", start = now ? Math.max(0, Math.round(now.ms / 1000)) : 0;
  const live = useRef({ onEnd, onWatch, start, at, volume });
  useEffect(() => { live.current = { onEnd, onWatch, start, at, volume }; });
  useEffect(() => {
    if (ready) return;
    const go = () => setReady(true);
    window.addEventListener("pointerdown", go, { once: true });
    window.addEventListener("keydown", go, { once: true });
    return () => { window.removeEventListener("pointerdown", go); window.removeEventListener("keydown", go); };
  }, [ready]);
  const playing = ready && !!v;
  useEffect(() => {
    if (!playing) return;
    live.current.onWatch(true);
    return () => live.current.onWatch(false);
  }, [playing]);
  useEffect(() => {
    const el = inside.current;
    if (!playing || !el) return;
    let alive = true;
    youtube().then((yt) => {
      if (!alive) return;
      const into = document.createElement("div");
      el.append(into);
      const { start: from, at: got } = live.current;
      player.current = new yt.Player(into, {
        host: "https://www.youtube-nocookie.com", videoId: v, width: "100%", height: "100%",
        playerVars: { autoplay: 1, playsinline: 1, rel: 0, controls: 0, disablekb: 1, start: from + Math.round((performance.now() - got) / 1000), origin: location.origin },
        events: {
          onReady: (e: { target: Player }) => e.target.setVolume(live.current.volume),
          onStateChange: (e: { data: number }) => { if (e.data === 0) live.current.onEnd(n); },
          // 지워졌거나 여기서 틀 수 없는 영상이면 넘긴다
          onError: () => setTimeout(() => live.current.onEnd(n), 5000),
        },
      });
    }).catch(() => { /* 유튜브에 닿지 못하면 조용히 둔다 */ });
    return () => { alive = false; player.current?.destroy(); player.current = null; el.replaceChildren(); };
  }, [playing, v, n]);
  useEffect(() => { try { player.current?.setVolume(volume); } catch { /* 아직 준비 전이면 준비될 때 맞춘다 */ } }, [volume]);
  // 전광판이 보이면 그 자리로, 아니면 구석으로
  useEffect(() => {
    if (!playing) return;
    let frame = 0, was = "";
    const place = () => {
      frame = requestAnimationFrame(place);
      const el = box.current, to = slot.current, room = el?.parentElement;
      if (!el || !to || !room) return;
      const r = seenRect(to), b = room.getBoundingClientRect();
      const inX = Math.min(r.right, b.right) - Math.max(r.left, b.left), inY = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
      const full = inX > r.width * 0.7 && inY > r.height * 0.7;
      const css = full ? `left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px` : "";
      if (css === was) return;
      was = css;
      el.style.cssText = css;
      el.dataset.corner = String(!full);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [playing, slot]);
  // 재생 화면을 누른 뒤에도 방향키로 걸을 수 있게 초점을 되돌린다
  useEffect(() => {
    const el = box.current;
    const back = () => { if (document.activeElement instanceof HTMLIFrameElement) { document.activeElement.blur(); window.focus(); } };
    el?.addEventListener("mouseleave", back);
    return () => el?.removeEventListener("mouseleave", back);
  }, [playing]);
  // 신청곡이 없을 때도 기본곡으로 돌아갈 길을 남긴다
  if (!playing) return onBack ? <div className={styles.empty} role="status" onPointerDown={(e) => e.stopPropagation()}><span>📺 지금 유튜브 신청곡이 없어요</span><button type="button" onClick={onBack}>🎵 기본곡으로</button></div> : null;
  return <div ref={box} className={styles.player} data-corner="true" aria-label={`재생 중: ${now?.title ?? ""}`} role="region" onPointerDown={(e) => e.stopPropagation()}>
    {/* 재생 화면 위를 덮지 않게 머리줄에 닫기를 둔다 */}
    <div className={styles.bar}><p title={now?.title}>♪ {now?.title}</p>{onBack && <button type="button" className={styles.back} title="도파민 클래스로 돌아가기" onClick={onBack}>🎵 기본곡으로</button>}<button type="button" aria-label="노래 끄고 화면 닫기" title="노래 끄고 닫기" onClick={onClose}>✕</button></div>
    <div ref={inside} className={styles.slot} />
  </div>;
}
