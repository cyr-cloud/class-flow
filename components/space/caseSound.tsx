"use client";

// 사건 파일의 소리(GAME-297, 2026-12-28 학생 의견 「애들 추궁당하는거 너무귀여워서 소리 필수일 것 같아요!」).
// 음원 파일 없이 브라우저가 직접 만든다(저작권 걱정 없음). 말소리는 사람마다 높이가 다른 짧은 「뾱뾱」이고, 끄고 켜는 것은 이 기기에 기억한다
import { useEffect, useSyncExternalStore } from "react";

const KEY = "case-sound", ears = new Set<() => void>();
let ac: AudioContext | null = null, out: GainNode | null = null;
const on = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
function ready(): AudioContext | null {
  if (typeof window === "undefined" || !on()) return null;
  if (!ac) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ac = new C(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination);
  }
  if (ac.state === "suspended") void ac.resume().catch(() => {});
  return ac;
}
/** 음 하나. to 를 주면 그 높이로 미끄러진다 */
function note(f: number, at: number, len: number, vol: number, type: OscillatorType = "sine", to?: number) {
  const a = ready(); if (!a || !out) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.03);
}
/** 휙 · 쾅 하는 바람 소리 */
function wind(at: number, len: number, vol: number, from: number, to: number) {
  const a = ready(); if (!a || !out) return;
  const b = a.createBuffer(1, Math.ceil(a.sampleRate * len), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + at;
  s.buffer = b; q.type = "bandpass"; q.Q.value = 0.8; q.frequency.setValueAtTime(from, t); q.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); s.connect(q).connect(g).connect(out); s.start(t);
}

/** 사람마다 말소리의 높이. 없는 사람은 이름으로 정한다(늘 같은 소리) */
const VOICE: Record<string, number> = { 태오: 165, 이든: 190, 현: 150, 준: 205, 코디: 215, 토리: 235, 라온: 245, 하루: 195, 건우: 160, 별동이: 620, 로지: 380, 봄: 430, 하이: 410, 조이: 385, 여울: 360, 나래: 400, 온유: 330, 보미: 390, 나: 280 };
const voice = (who: string) => VOICE[who] ?? 210 + ([...who].reduce((a, c) => a + c.charCodeAt(0), 0) % 9) * 24;
/** 글자가 찍힐 때마다 부른다. 두 글자에 한 번, 빈칸은 쉰다. 놀라면 높고 빠르게 떨린다 */
export function sayLetter(who: string, text: string, i: number, mood?: string) {
  const c = text[i - 1]; if (!c || i % 2 === 0 || /[\s.,…!?「」]/.test(c)) return;
  const f = voice(who) * (mood === "shock" ? 1.28 : mood === "smile" ? 1.1 : 1) * (0.94 + (c.charCodeAt(0) % 7) * 0.02);
  note(f, 0, who === "나" ? 0.04 : 0.06, who === "나" ? 0.05 : 0.11, who === "별동이" ? "square" : "triangle", f * (/[?？]/.test(text.at(-1) ?? "") && i > text.length - 6 ? 1.3 : 0.9));
}
export const caseSound = {
  /** 「그 말, 이상해요!」 */
  hit() { wind(0, 0.22, 0.5, 500, 5200); note(98, 0.17, 0.5, 0.7, "sawtooth", 46); wind(0.17, 0.35, 0.7, 1800, 160); [523, 659, 784, 1047].forEach((f, i) => note(f, 0.24 + i * 0.045, 0.42, 0.16, "square")); },
  press() { note(330, 0, 0.07, 0.16, "triangle"); note(440, 0.07, 0.1, 0.16, "triangle"); },
  /** 헛짚었다. 등불이 하나 꺼진다 */
  wrong() { note(233, 0, 0.16, 0.26, "square", 208); note(174, 0.17, 0.36, 0.26, "square", 124); },
  evidence() { [784, 988, 1319, 1568].forEach((f, i) => note(f, i * 0.07, 0.3, 0.2, "sine")); },
  right() { [523, 659, 784].forEach((f, i) => note(f, i * 0.08, 0.34, 0.2, "triangle")); },
  /** 게임 소리: 맑은 종 하나 · 터지는 소리(이어 터질수록 높다) */
  bell(f: number) { note(f, 0, 0.5, 0.26, "sine"); note(f * 2, 0, 0.3, 0.07, "sine"); },
  pop(n = 0) { const f = 420 * 1.12 ** Math.min(n, 8); note(f, 0, 0.12, 0.2, "triangle", f * 1.7); },
  page() { wind(0, 0.09, 0.14, 2600, 5200); },
  solve() { [523, 523, 523, 698, 880, 1047].forEach((f, i) => note(f, [0, 0.12, 0.24, 0.38, 0.52, 0.68][i], i === 5 ? 1.1 : 0.24, 0.22, "square")); [262, 349, 440].forEach((f) => note(f, 0.68, 1.2, 0.16, "triangle")); },
};
/** 추궁하는 동안 낮게 깔리는 두근두근. 말풍선이 나오는 동안에도 이어진다 */
export function useTension(live: boolean) {
  const heard = useSoundOn();
  useEffect(() => {
    if (!live || !heard) return;
    let i = 0; const beat = () => { if (document.hidden) return; const b = [73, 73, 87, 65][Math.floor(i / 4) % 4]; if (i % 2 === 0) { note(b, 0, 0.16, 0.3, "sine", b * 0.7); note(b, 0.17, 0.13, 0.18, "sine", b * 0.7); } if (i % 4 === 3) note(b * 8, 0.1, 0.05, 0.035, "square"); i++; };
    const t = window.setInterval(beat, 520); return () => window.clearInterval(t);
  }, [live, heard]);
}
const useSoundOn = () => useSyncExternalStore((f) => { ears.add(f); return () => ears.delete(f); }, on, () => true);
export function SoundButton({ className }: { className?: string }) {
  const v = useSoundOn();
  return <button type="button" aria-pressed={v} className={className} onClick={() => { try { localStorage.setItem(KEY, v ? "off" : "on"); } catch { /* 기억하지 못해도 이번에는 바뀐다 */ } ears.forEach((f) => f()); if (!v) caseSound.right(); }}>{v ? "🔊 소리" : "🔇 소리"}</button>;
}
