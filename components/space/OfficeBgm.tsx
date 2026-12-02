"use client";
// 오피스 배경음(GAME-73, 2026-12-02 사용자 요청 「여기서는 유튜브 영상 그냥 꺼주고, 차분한 오피스에 맞는 bgm으로」).
// 음원 파일 없이 브라우저가 직접 만든다(저작권 걱정 없음): 부드러운 화음 패드 + 가끔 울리는 전자피아노 음.
// 마을 노래 켬·볼륨 설정을 그대로 따른다. 화면에는 아무것도 그리지 않는다.
import { useEffect, useRef } from "react";

const BAR = 4.8; // 화음 하나 길이(초)
// Fmaj7 → Em7 → Dm7 → Cmaj7 (가운데 옥타브 주파수)
const CHORDS = [
  [174.61, 220.0, 261.63, 329.63],
  [164.81, 196.0, 246.94, 293.66],
  [146.83, 174.61, 220.0, 261.63],
  [130.81, 164.81, 196.0, 246.94],
];

export function OfficeBgm({ volume }: { volume: number }) {
  const master = useRef<GainNode | null>(null);
  const level = (v: number) => (v / 100) * 0.22;

  useEffect(() => {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ac = new Ctx();
    const out = ac.createGain();
    out.gain.value = 0;
    const tone = ac.createBiquadFilter();
    tone.type = "lowpass"; tone.frequency.value = 1100; tone.Q.value = 0.3;
    tone.connect(out).connect(ac.destination);
    master.current = out;
    out.gain.setTargetAtTime(level(volume), ac.currentTime + 0.1, 1.2);

    const pad = (f: number, at: number) => {
      for (const detune of [-6, 6]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = "triangle"; o.frequency.value = f; o.detune.value = detune;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.05, at + 1.4);
        g.gain.setValueAtTime(0.05, at + BAR - 0.6);
        g.gain.linearRampToValueAtTime(0, at + BAR + 1.2);
        o.connect(g).connect(tone);
        o.start(at); o.stop(at + BAR + 1.3);
      }
    };
    const key = (f: number, at: number) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f * 2;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.06, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, at + 2.2);
      o.connect(g).connect(tone);
      o.start(at); o.stop(at + 2.3);
    };

    let bar = 0, next = ac.currentTime + 0.2;
    const plan = () => {
      // 두 마디 앞까지 미리 깔아 둔다(탭이 뒤로 가도 끊기지 않게)
      while (next < ac.currentTime + BAR * 2) {
        const chord = CHORDS[bar % CHORDS.length];
        chord.forEach((f) => pad(f, next));
        for (let i = 0; i < 4; i++) if (Math.random() < 0.55) key(chord[Math.floor(Math.random() * chord.length)], next + i * (BAR / 4) + Math.random() * 0.15);
        bar += 1; next += BAR;
      }
    };
    plan();
    const timer = setInterval(plan, 1000);
    // 브라우저가 소리를 막아 두면 첫 키·클릭에 연다
    const wake = () => { if (ac.state === "suspended") void ac.resume(); };
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", wake);
    wake();
    return () => {
      clearInterval(timer);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", wake);
      master.current = null;
      out.gain.setTargetAtTime(0, ac.currentTime, 0.3);
      setTimeout(() => void ac.close(), 1200);
    };
    // 볼륨은 아래 effect가 따로 맞춘다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const g = master.current;
    if (g) g.gain.setTargetAtTime(level(volume), g.context.currentTime, 0.2);
  }, [volume]);

  return null;
}
