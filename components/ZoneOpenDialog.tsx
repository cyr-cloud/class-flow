"use client";

// 존이 열렸을 때 알리는 창 (2026-12-03 사용자 「존이 열릴 때도 캐릭터 획득처럼 별도의 모달창 … 중세왕국 존이 열렸습니다!」).
// 그 컬렉션 캐릭터를 처음 얻어 마을 공간이 열리면 상단 바(HeaderFootprints)가 한 번 띄운다.
// 존 소개 영상(video)이 있으면 창 안에서 포스터를 눌러 볼 수 있다(2026-12-05 사용자 「앱에 연결해」, 오피스 CHAPTER 1).

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type ZoneVideo = { src: string; poster: string; title: string; length: string };

export const ZONE_INFO: Record<string, { icon: string; name: string; how: string; what: string; video?: ZoneVideo }> = {
  office: { icon: "🏢", name: "오피스", how: "마을 오른쪽 오피스 건물 문으로 들어가거나, 마을 위 「마을 ▾」에서 바로 갈 수 있어요.", what: "책상에 앉아 집중하고, 강아지 직원들이 마케팅 퀴즈를 내요. 오피스 캐릭터로 맞히면 발자국 2배!",
    video: { src: "/media/office-zone-chapter1.mp4", poster: "/media/office-zone-chapter1-poster.jpg", title: "CHAPTER 1. 우당탕탕 오피스", length: "2:18" } },
  medieval: { icon: "🏰", name: "중세 왕국", how: "마을 맨 아래 가운데 돌 아치 문으로 내려가거나, 마을 위 「마을 ▾」에서 바로 갈 수 있어요.", what: "성, 도서관, 훈련장, 주점이 있고, 고양이들이 Python 퀴즈를 내요. 중세 왕국 캐릭터로 맞히면 발자국 2배!",
    // 2026-12-06 사용자 「영상 반영해 존 입장할때」 — CHAPTER 2 소개영상(오피스와 같은 방식)
    video: { src: "/media/medieval-zone-chapter2.mp4", poster: "/media/medieval-zone-chapter2-poster.jpg", title: "CHAPTER 2. 왁자지껄 왕국", length: "2:24" } },
  // 2026-12-14 사용자 「앱에 연결해」 — CHAPTER 3 소개영상. 판타지 컬렉션에는 아직 space가 없어(관리자만 입장)
  // 「존이 열렸어요」 창은 뜨지 않고, 존에 들어올 때 ZoneIntroDialog로만 나온다
  fantasy: { icon: "🗺️", name: "판타지 모험대", how: "중세 왕국 안의 「🗺️ 판타지 모험대」 문으로 들어갈 수 있어요.", what: "작전본부, 모닥불 광장, 별의 탑 도서관, 정령의 샘이 있고, 숲 동물들이 AI 에이전트와 프롬프트 퀴즈를 내요.",
    video: { src: "/media/fantasy-zone-chapter3.mp4", poster: "/media/fantasy-zone-chapter3-poster.jpg", title: "CHAPTER 3. 길 잃은 모험대", length: "2:27" } },
  // 2026-12-22 사용자 「연결해서 올려」 — CHAPTER 4 소개영상. 스튜디오는 아직 관리자만 들어가서, 들어올 때 ZoneIntroDialog로만 나온다
  creator: { icon: "🎬", name: "크리에이터 스튜디오", how: "마을 오른쪽 끝 「🎬 크리에이터 스튜디오」 문으로 들어갈 수 있어요.", what: "오늘 촬영, 편집실, 촬영 세트장, AI 갤러리, 녹음 부스, 인터뷰 부스, 내 채널이 있어요.",
    video: { src: "/media/creator-zone-chapter4.mp4", poster: "/media/creator-zone-chapter4-poster.jpg", title: "CHAPTER 4. 불 꺼진 생방송", length: "3:31" } },
  // 2026-12-31 사용자 「앱에 연결하기」 — CHAPTER 5 소개영상(ZONE-VID-05). 이미 열린 사람에게는 「존이 열렸어요」 창이 다시 뜨지 않고(HeaderFootprints의 known), 골목에 들어올 때 ZoneIntroDialog로 나온다
  golmok: { icon: "🏮", name: "골목 마을", how: "크리에이터 스튜디오 오른쪽 끝 아치 문으로 들어가거나, 마을 위 「마을 ▾」에서 바로 갈 수 있어요.", what: "가게 여덟 곳에서 데이터 문제를 풀고, 길고양이 여섯 마리가 데이터 분석과 SQL 퀴즈를 내요. 골목 마을 캐릭터로 맞히면 발자국 2배! 금요일부터 일요일까지 저녁에는 야시장이 열려요.",
    video: { src: "/media/golmok-zone-chapter5.mp4", poster: "/media/golmok-zone-chapter5-poster.jpg", title: "CHAPTER 5. 마지막 손님", length: "3:11" } },
};

export default function ZoneOpenDialog({ zone, onClose }: { zone: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { ref.current?.showModal(); }, []);
  const z = ZONE_INFO[zone];
  if (!z) return null;
  const v = z.video;
  return (
    <dialog ref={ref} onClose={() => { clip.current?.pause(); onClose(); }} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="zone-open-title"
      className={`m-auto ${v ? "w-[min(640px,calc(100vw-24px))]" : "w-[min(440px,calc(100vw-24px))]"} max-h-[94dvh] overflow-y-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/60`}>
      <div className="relative bg-mocha-tint px-6 pb-6 pt-7 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {["🎉", "✨", "🗝️", "⭐", "🎊", "✨"].map((e, i) => (
            <span key={i} className="absolute text-2xl motion-safe:animate-bounce" style={{ left: `${8 + i * 16}%`, top: `${i % 2 ? 14 : 4}%`, animationDelay: `${i * 0.15}s` }}>{e}</span>
          ))}
        </div>
        <span aria-hidden="true" className="relative block text-6xl motion-safe:animate-[pulse_1.6s_ease-in-out_2]">{z.icon}</span>
        <p className="relative mt-2 text-sm font-bold text-mocha-deep">새 존이 열렸어요!</p>
        <h2 id="zone-open-title" className="relative mt-1 break-keep text-3xl font-black">{z.name} 존이 열렸어요!</h2>
      </div>
      {v && (
        <div className="px-6 pt-5">
          {playing ? (
            <video ref={clip} src={v.src} poster={v.poster} controls autoPlay playsInline aria-label={`${v.title} 영상`} onError={() => setFailed(true)} className="aspect-video w-full rounded-2xl bg-black object-contain" />
          ) : (
            <button type="button" onClick={() => { setFailed(false); setPlaying(true); }} className="group relative block w-full overflow-hidden rounded-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={v.poster} alt="" width={960} height={540} className="aspect-video w-full object-cover" />
              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center bg-black/20"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-ink/90 text-xl text-white transition-transform group-hover:scale-110">▶</span></span>
              <span className="sr-only">{v.title} 영상 보기, {v.length}</span>
            </button>
          )}
          <p className="mt-2 flex justify-between gap-2 text-xs text-ink-soft"><span className="font-bold text-ink">{v.title}, {v.length}</span><span className="break-keep">AI로 만든 영상, 목소리, 노래</span></p>
          {failed && <p role="alert" className="mt-1 text-xs">영상을 불러오지 못했어요. 잠시 후 다시 눌러 주세요.</p>}
        </div>
      )}
      <div className="grid gap-2 px-6 pt-5 text-sm leading-relaxed text-ink-soft">
        <p>{z.what}</p>
        <p className="rounded-2xl bg-cream p-3 font-semibold text-ink">{z.how}</p>
      </div>
      <div className="flex gap-2 p-6">
        <Link href="/space" onClick={() => ref.current?.close()} className="flex-1 rounded-full bg-ink px-4 py-3 text-center text-sm font-bold text-white hover:bg-mocha-deep">마을로 가기</Link>
        <button type="button" autoFocus onClick={() => ref.current?.close()} className="rounded-full bg-gardenia px-5 py-3 text-sm font-bold text-ink">닫기</button>
      </div>
    </dialog>
  );
}
