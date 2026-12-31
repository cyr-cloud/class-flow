"use client";
// 존 노래 플레이어(MUSIC-01, 2026-12-02 사용자 요청 「옆에 재생 곡 이름, 음파 모양, 클릭하면 가사, 오른쪽 아래」).
// 화면 오른쪽 아래에 곡 이름과 음파를 띄우고, 누르면 가사 창이 열린다.
// 켜기·끄기와 소리 크기는 부모(마을 노래 설정)가 정한다. 자동 재생이 막히면 ▶ 버튼을 보여 준다.
import { useEffect, useRef, useState } from "react";
import { lyricBlocks, type ZoneSong as Song } from "@/lib/music/songs";
import styles from "./ZoneSong.module.css";

const BARS = 14;
const IDLE = Array.from({ length: BARS }, () => 0.15);

// onNext가 있으면 「유튜브 신청곡으로」 버튼을 보여 준다(메인존: 유코 노래 → 전광판 신청곡, 2026-12-04 사용자 「버튼을 명확하게」)
export function ZoneSong({ song, volume, onNext }: { song: Song; volume: number; onNext?: () => void }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const [playing, setPlaying] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [open, setOpen] = useState(false);
  const [bars, setBars] = useState<number[]>(IDLE);
  const level = (v: number) => Math.min(1, Math.max(0, v / 100)) * 0.6;

  // 음파: 실제 소리를 읽는다. 움직임 줄이기를 켠 사람은 멈춘 막대로 보여 준다
  function hookAnalyser() {
    const el = audio.current;
    if (!el || analyser.current) return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    try {
      const ac = new Ctx();
      const node = ac.createAnalyser();
      node.fftSize = 64;
      ac.createMediaElementSource(el).connect(node);
      node.connect(ac.destination);
      ctx.current = ac;
      analyser.current = node;
    } catch { /* 음파 없이 소리만 */ }
  }

  // 소리가 음파 분석기를 거치므로, 분석기가 멈춰 있으면(자동 재생 막힘) 소리도 안 난다 → ▶ 버튼을 보여 준다
  function begin(): Promise<boolean> {
    const el = audio.current;
    if (!el) return Promise.resolve(false);
    hookAnalyser();
    return (ctx.current?.resume() ?? Promise.resolve())
      .then(() => el.play())
      .then(() => {
        if (ctx.current && ctx.current.state !== "running") { el.pause(); return false; }
        return true;
      }, () => false);
  }

  function start() { void begin().then((ok) => setBlocked(!ok)); }

  useEffect(() => {
    const el = audio.current;
    if (el) el.volume = level(volume);
    void begin().then((ok) => { if (!ok) setBlocked(true); });
    return () => { el?.pause(); void ctx.current?.close(); ctx.current = null; analyser.current = null; };
    // 곡이 바뀔 때만 다시 시작한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [song.src]);

  useEffect(() => { if (audio.current) audio.current.volume = level(volume); }, [volume]);

  useEffect(() => {
    if (!playing) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const data = new Uint8Array(32);
    let drawn = 0;
    const tick = (now = 0) => {
      // 막대는 1초에 12번이면 충분하다. 매 화면마다 다시 그리면 마을까지 느려진다(GAME-349)
      if (!still && now - drawn < 80) { raf = requestAnimationFrame(tick); return; }
      drawn = now;
      if (still) { setBars(IDLE.map((_, i) => 0.35 + 0.3 * Math.abs(Math.sin(i)))); return; }
      const node = analyser.current;
      if (node) {
        node.getByteFrequencyData(data);
        setBars(Array.from({ length: BARS }, (_, i) => Math.max(0.12, data[i + 1] / 255)));
      } else {
        const t = performance.now() / 260;
        setBars(Array.from({ length: BARS }, (_, i) => 0.25 + 0.5 * Math.abs(Math.sin(t + i * 0.7))));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  return (
    <div className={styles.wrap} data-blocked={blocked || undefined} onPointerDown={(e) => e.stopPropagation()}>
      <audio ref={audio} src={song.src} loop preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
      {open && (
        <section className={styles.lyrics} aria-label={`${song.title} 가사`}>
          <header>
            <b>♪ {song.title}</b>
            <button type="button" aria-label="가사 닫기" title="닫기" onClick={() => setOpen(false)}>✕</button>
          </header>
          <div className={styles.body}>
            {lyricBlocks(song.lyrics).map((b, i) => (
              <p key={i}>{b.head && <small>{b.head}</small>}{b.lines.map((l, j) => <span key={j}>{l}</span>)}</p>
            ))}
          </div>
          <footer>AI(Suno)로 만든 노래예요</footer>
        </section>
      )}
      <div className={styles.player}>
        {blocked ? (
          <button type="button" className={styles.play} aria-label={`${song.title} 재생`} onClick={start}>▶</button>
        ) : (
          <span className={styles.wave} data-on={playing || undefined} aria-hidden="true">
            {(playing ? bars : IDLE).map((h, i) => <i key={i} style={{ transform: `scaleY(${h})` }} />)}
          </span>
        )}
        <button type="button" className={styles.title} aria-expanded={open} title="가사 보기" onClick={() => setOpen((v) => !v)}>
          <small>지금 흐르는 AI 노래</small>
          <b>{song.title}</b>
        </button>
        {onNext && <button type="button" className={styles.next} title="전광판에 신청한 유튜브 노래로 바꿔요" onClick={onNext}>📺 유튜브 신청곡으로</button>}
      </div>
    </div>
  );
}
