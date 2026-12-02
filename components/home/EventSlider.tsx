"use client";

// 메인 이벤트 배너 (2026-12-02 사용자 요청). 소개 영상 자리에 놓고, 마을 소식과 이벤트를 자동으로 넘겨 보여 준다.
// - 6초마다 넘어간다. 마우스를 올리거나 안에 초점이 있으면, 다른 탭에 있으면, 「멈춤」을 누르면 멈춘다
// - 움직임 줄이기를 켠 사람에게는 저절로 넘기지 않는다
// - 마을 슬라이드: 로그인 전이면 로그인을 거쳐 마을로 간다. 로그인했지만 마을이 닫힌 회원에게는 소개 영상만 보인다
// - 숫자는 실제 규칙 그대로(출석: DB village_visit, 꼬마 AI: chat-server/bot.mjs·village_catch, 대결: lib/duel/model DUEL_STAKES)
// - 그림은 로컬 시험 마을에서 찍은 실제 화면과 마을 그림(public/home)

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import PromoVideo from "@/components/PromoVideo";
import { accountStatus } from "@/lib/auth/statusStore";

interface Slide { id: string; tag: string; title: string; text: string; chips?: string[]; tone: string; dark?: boolean; art: React.ReactNode; village?: boolean; /** 단추가 갈 곳(기본은 마을)과 글자 */ to?: { href: string; label: string }; /** 이때만 보인다 */ when?: () => boolean }

/** 2026년 12월(한국 시간) */
const december2026 = () => { const k = new Date(Date.now() + 9 * 3600 * 1000); return k.getUTCFullYear() === 2026 && k.getUTCMonth() === 11; };

const SLIDES: Slide[] = [
  {
    id: "village", tag: "NEW · 같이 공부하기 마을", title: "내 캐릭터로 모여서 같이 공부해요", village: true, dark: true, tone: "bg-ink",
    text: "광장에서 친구들과 이야기하고, 벤치나 책상에 앉아 25분 같이 집중해요.",
    chips: ["🪑 같이 집중", "🐶 강아지 퀴즈", "⚔️ 퀴즈 대결", "✨ 꼬마 AI"],
    art: <Image src="/home/village.webp" alt="크리스마스 트리가 있는 마을 광장에 캐릭터와 강아지가 있는 모습" width={880} height={496} priority className="h-full w-full object-cover" />,
  },
  {
    // 12월에 첫 알을 연 회원에게 그 캐릭터의 크리스마스 의상을 준다(DB xmas2026_mine, 2026-12-01 사용자 결정)
    id: "xmas", tag: "12월 한정 · 크리스마스 의상 선물", title: "12월에 첫 캐릭터를 만나면 크리스마스 옷까지!", village: true, tone: "bg-[#f6e3dd]", when: december2026,
    text: "12월 31일까지 마이페이지에서 첫 캐릭터 알을 열면, 그 캐릭터의 크리스마스 의상을 선물로 드려요. 옷장에서 갈아입고 마을을 걸어 보세요.",
    chips: ["🎄 12월 31일까지", "🎁 첫 알 캐릭터 의상", "👗 옷장에서 갈아입기"],
    to: { href: "/me", label: "알 열러 가기 →" },
    art: <div className="flex h-full items-end justify-center px-4 pb-2"><Image src="/home/xmas2.webp" alt="" width={360} height={360} className="h-auto max-h-[72%] w-[30%] max-w-[190px] object-contain" /><Image src="/home/xmas1.webp" alt="크리스마스 의상을 입은 캐릭터들" width={360} height={360} className="-mx-[3%] h-auto max-h-[92%] w-[40%] max-w-[260px] object-contain" /><Image src="/home/xmas3.webp" alt="" width={360} height={360} className="h-auto max-h-[72%] w-[30%] max-w-[190px] object-contain" /></div>,
  },
  {
    id: "box", tag: "12월 한정 · 매일 선물상자", title: "트리 밑 선물상자를 매일 열어 보세요", village: true, tone: "bg-[#f6e3dd]", when: december2026,
    text: "마을 크리스마스 트리 밑 선물상자를 하루 한 번 열 수 있어요. 캐릭터 알, 발자국, 아니면 꽝! 이미 있는 캐릭터가 나오면 발자국으로 바꿔 줘요.",
    chips: ["🥚 알 20%", "🐾 발자국 40%", "💨 꽝 40%"],
    art: <div className="flex h-full items-center justify-center"><span aria-hidden="true" className="text-[120px] leading-none motion-safe:animate-bounce">🎁</span></div>,
  },
  {
    id: "visit", tag: "EVENT · 매일 출석 도장", title: "마을에 들어오면 도장이 쾅!", village: true, tone: "bg-mocha-tint",
    text: "하루 한 번 출석하면 발자국 2개. 도장 7개마다 5개, 한 달을 모두 채우면 20개를 더 받아요.",
    chips: ["📅 매일 +2", "🎁 7개마다 +5", "🏅 개근 +20"],
    art: <div className="flex h-full items-end justify-center overflow-hidden pt-6"><Image src="/home/calendar.webp" alt="12월 출석 달력에 발자국 도장이 찍힌 모습" width={420} height={460} className="h-auto w-[78%] max-w-[300px] rounded-t-2xl shadow-[0_6px_24px_#0002]" /></div>,
  },
  {
    id: "bot", tag: "EVENT · 꼬마 AI를 잡아라", title: "4시간마다 꼬마 AI가 나타나요", village: true, tone: "bg-gardenia",
    text: "마을 어딘가에 나타난 꼬마 AI에게 가까이 가서 잡아 보세요. 가장 먼저 잡은 사람이 발자국 10개!",
    chips: ["⏰ 4시간마다", "🏃 먼저 잡으면 +10", "📢 등장 알림"],
    art: <div className="relative flex h-full items-center justify-center"><span aria-hidden="true" className="absolute h-40 w-40 rounded-full bg-paper/70 blur-2xl" /><Image src="/home/bot.webp" alt="마을을 돌아다니는 꼬마 AI" width={240} height={320} className="relative h-[82%] w-auto object-contain motion-safe:animate-bounce" /></div>,
  },
  {
    id: "duel", tag: "EVENT · 퀴즈 대결", title: "친구에게 퀴즈 대결 신청!", village: true, tone: "bg-cream",
    text: "AI 기초·트렌드 문제를 먼저 맞히면 이겨요. 발자국 1개부터 ×2, ×5까지 걸 수 있어요.",
    chips: ["⚔️ 1 : 1", "🐾 ×1 · ×2 · ×5", "🏆 WIN / LOSE"],
    art: <div className="flex h-full items-end justify-center gap-1 pb-2"><Image src="/home/yuko.webp" alt="" width={360} height={360} className="h-[78%] w-auto object-contain" /><b aria-hidden="true" className="mb-[30%] rounded-full bg-ink px-3 py-1 text-lg font-black italic text-white">VS</b><Image src="/home/rival.webp" alt="" width={360} height={360} className="h-[78%] w-auto -scale-x-100 object-contain" /></div>,
  },
  {
    id: "video", tag: "VIDEO · ClassFlow 1분 소개", title: "보여주는 수업에서, 함께하는 수업으로", tone: "bg-paper",
    text: "강사가 슬라이드를 넘기면 학생 화면도 같이 넘어가고, 퀴즈·투표·실습 결과물까지 한 화면에서 이어져요.",
    art: <PromoVideo variant="slide" />,
  },
];
const EVERY = 6000;

const QUERY = "(prefers-reduced-motion: reduce)";
const reduced = () => window.matchMedia(QUERY).matches;
const followReduced = (tell: () => void) => { const m = window.matchMedia(QUERY); m.addEventListener("change", tell); return () => m.removeEventListener("change", tell); };

export default function EventSlider() {
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const still = useSyncExternalStore(followReduced, reduced, () => true);
  const closed = !!status?.signedIn && !status.game;
  const slides = SLIDES.filter((s) => !(closed && s.village) && (!s.when || s.when()));
  const guest = !!status && !status.signedIn;
  const [at, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [hold, setHold] = useState(false);
  const n = slides.length, now = at % n;
  const go = (i: number) => setAt(((i % n) + n) % n);

  useEffect(() => {
    if (n < 2 || stopped || hold || still) return;
    const id = setTimeout(() => { if (document.visibilityState === "visible") setAt((a) => (a + 1) % n); }, EVERY);
    return () => clearTimeout(id);
  }, [at, n, stopped, hold, still]);

  // 손가락으로 밀어 넘기기
  const from = useRef<number | null>(null);
  return (
    <section aria-roledescription="carousel" aria-label="마을 소식과 이벤트" className="mt-8"
      onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setHold(false); }}>
      <div className="relative overflow-hidden rounded-3xl border border-line-strong"
        onPointerDown={(e) => { if (e.pointerType !== "mouse") from.current = e.clientX; }}
        onPointerUp={(e) => { if (from.current === null) return; const d = e.clientX - from.current; from.current = null; if (Math.abs(d) > 50) go(now + (d < 0 ? 1 : -1)); }}
        onPointerCancel={() => { from.current = null; }}>
        <div className="flex transition-transform duration-500 ease-out motion-reduce:transition-none" style={{ transform: `translateX(-${now * 100}%)` }}>
          {slides.map((s, i) => (
            <div key={s.id} role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${n}: ${s.title}`} aria-hidden={i !== now} inert={i !== now}
              className={`grid w-full shrink-0 grid-rows-[11rem_1fr] md:min-h-[300px] md:grid-cols-[1.05fr_1fr] md:grid-rows-1 ${s.tone} ${s.dark ? "text-white" : "text-ink"}`}>
              <div className="relative min-h-0 overflow-hidden md:order-last">{s.art}</div>
              <div className="flex flex-col justify-center p-6 pb-16 sm:p-8 sm:pb-16">
                <p className={`text-xs font-bold tracking-wide ${s.dark ? "text-[#ffcf6b]" : "text-mocha-deep"}`}>{s.tag}</p>
                <h2 className="mt-2 text-2xl font-bold leading-snug break-keep sm:text-[28px]">{s.title}</h2>
                <p className={`mt-2 text-sm leading-6 break-keep ${s.dark ? "text-white/80" : "text-ink-soft"}`}>{s.text}</p>
                {s.chips && (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {s.chips.map((c) => <li key={c} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${s.dark ? "bg-white/15" : "bg-paper/80 text-ink"}`}>{c}</li>)}
                  </ul>
                )}
                {s.village && (
                  <Link href={guest ? `/login?next=${encodeURIComponent(s.to?.href ?? "/space")}` : s.to?.href ?? "/space"} className={`mt-5 w-fit rounded-full px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-mocha-deep ${s.dark ? "bg-mocha" : "bg-ink"}`}>
                    {guest ? `로그인하고 ${s.to ? "시작하기" : "마을 가기"} →` : s.to?.label ?? "마을로 가기 →"}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>

        {n > 1 && (
          <div className="absolute bottom-3 left-6 flex items-center gap-1 sm:left-8">
            <button type="button" aria-label="이전 소식" onClick={() => go(now - 1)} className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-ink shadow-sm hover:bg-paper">‹</button>
            <div role="group" aria-label="소식 고르기" className="flex items-center gap-1 rounded-full bg-paper/90 px-2.5 py-3 shadow-sm">
              {slides.map((s, i) => (
                <button key={s.id} type="button" aria-label={`${i + 1}번째 소식: ${s.title}`} aria-current={i === now} onClick={() => go(i)}
                  className={`h-2 rounded-full transition-all ${i === now ? "w-6 bg-mocha" : "w-2 bg-line-strong hover:bg-mute"}`} />
              ))}
            </div>
            <button type="button" aria-label="다음 소식" onClick={() => go(now + 1)} className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-ink shadow-sm hover:bg-paper">›</button>
            {!still && (
              <button type="button" aria-label={stopped ? "자동 넘기기 다시 켜기" : "자동 넘기기 멈추기"} aria-pressed={stopped} onClick={() => setStopped((v) => !v)}
                className="grid h-8 w-8 place-items-center rounded-full bg-paper/90 text-[11px] text-ink shadow-sm hover:bg-paper">{stopped ? "▶" : "❚❚"}</button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
