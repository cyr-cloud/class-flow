"use client";

// 로그인 전 소개(2026-12-07 사용자: 「아는 사람이 사이트 들어가면 바로 로그인부터 시킨다고 온보딩좀 만들어달라네」 → 「로그인 전 소개 화면」).
// 로그인 화면에 처음 온 브라우저에만 세 장짜리 소개를 먼저 보여 준다. 끝까지 보거나 건너뛰면 다시 뜨지 않는다.

import Image from "next/image";
import { useState, useSyncExternalStore } from "react";

export const WELCOME_KEY = "cf-welcome-v1";

const SLIDES = [
  {
    icon: "🏡",
    title: "같이 공부하는 마을",
    body: "내 캐릭터로 마을에 모여 같이 집중하고, 퀴즈와 오늘의 의뢰를 하며 발자국을 모아요.",
    art: <Image src="/home/village.webp" alt="캐릭터들이 모여 있는 마을 광장" width={880} height={496} priority className="h-full w-full object-cover" />,
  },
  {
    icon: "🥚",
    title: "첫 알을 열면 내 캐릭터",
    body: "가입하면 알 하나를 받아요. 열면 나만의 캐릭터가 나오고, 모을수록 친구와 의상이 늘어나요.",
    art: (
      <div className="grid h-full grid-cols-[1.15fr_1fr_1fr_1fr] items-end gap-1 bg-gardenia px-5 pb-4">
        <Image src="/home/welcome-egg.webp" alt="별무늬 알" width={420} height={515} className="h-auto w-full object-contain" />
        {[1, 2, 3].map((n) => <Image key={n} src={`/home/welcome-c${n}.webp`} alt="" width={360} height={360} className="h-auto w-full origin-bottom scale-[1.3] object-contain" />)}
      </div>
    ),
  },
  {
    icon: "🎁",
    title: "무료 · 1분이면 시작",
    body: "가진 계정이나 이메일로 바로 시작해요. 수업에만 참여할 거라면 로그인 없이 첫 화면에서 참여 코드로 들어가도 돼요.",
    art: (
      <div className="flex h-full items-end justify-center bg-mocha-tint">
        <Image src="/illustrations/student.webp" alt="" width={627} height={640} className="h-[92%] w-auto object-contain object-bottom" />
      </div>
    ),
  },
];

// 본 적이 있는가. 서버와 첫 그림에서는 「봤다」로 둬서 로그인 화면이 먼저 그려진다
const seen = {
  subscribe: (f: () => void) => { window.addEventListener("storage", f); return () => window.removeEventListener("storage", f); },
  read: () => { try { return localStorage.getItem(WELCOME_KEY) === "1"; } catch { return true; } },
  server: () => true,
};

export default function WelcomeIntro({ skip = false }: { skip?: boolean }) {
  const already = useSyncExternalStore(seen.subscribe, seen.read, seen.server);
  const [closed, setClosed] = useState(false);
  const [i, setI] = useState(0);
  if (skip || already || closed) return null;
  const close = () => {
    try { localStorage.setItem(WELCOME_KEY, "1"); } catch { /* 저장 못 해도 이번엔 닫는다 */ }
    setClosed(true);
  };
  const s = SLIDES[i], last = i === SLIDES.length - 1;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="fixed inset-0 z-50 overflow-y-auto bg-cream/95 p-4 backdrop-blur-sm">
      <div className="mx-auto my-[max(1rem,calc(50vh-17rem))] w-full max-w-md overflow-hidden rounded-3xl border border-line bg-paper shadow-xl">
        <div className="aspect-[16/9] w-full overflow-hidden bg-cream">{s.art}</div>
        <div className="p-6 sm:p-7">
          <p className="eyebrow">CLASSFLOW · {i + 1}/{SLIDES.length}</p>
          <h2 id="welcome-title" className="mt-3 text-2xl font-bold text-ink"><span aria-hidden="true">{s.icon} </span>{s.title}</h2>
          <p className="mt-3 text-sm leading-6 text-ink-soft">{s.body}</p>
          <div className="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
            {SLIDES.map((_, n) => <span key={n} className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-mocha" : "w-2 bg-line-strong"}`} />)}
          </div>
          <div className="mt-6 flex items-center gap-3">
            {!last && <button type="button" onClick={close} className="text-sm font-medium text-mute hover:text-mocha">건너뛰기</button>}
            {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="ml-auto rounded-full border border-line-strong px-4 py-3 text-sm font-semibold text-ink-soft hover:border-mocha">이전</button>}
            <button type="button" onClick={() => (last ? close() : setI(i + 1))}
              className={`${i > 0 ? "" : "ml-auto "}${last ? "flex-1 " : ""}rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-mocha-deep`}>
              {last ? "시작하기 →" : "다음 →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
