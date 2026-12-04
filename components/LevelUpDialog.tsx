"use client";

// 레벨업 창과 캐릭터 획득 창 (2026-12-02 사용자 요청). 상단 바가 발자국을 다시 읽을 때 띄운다.
// 레벨이 오르면 「Lv.N 달성!」, 그 레벨에서 캐릭터가 열리면 그 캐릭터의 그림·대사를 함께 보여 준다.

import Link from "next/link";
import { useEffect, useRef } from "react";
import LevelBar from "@/components/LevelBar";
import type { NewCharacter } from "@/lib/footprints/claim";

export default function LevelUpDialog({ level, up, got, bonus = 0, earned, onClose }: {
  level: number; /** 레벨이 올랐는가(아니면 캐릭터만 받은 것) */ up: boolean; got: NewCharacter[]; /** 이미 가진 캐릭터 대신 받은 발자국 */ bonus?: number; earned: number; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const one = got.length === 1 ? got[0] : null;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="levelup-title"
      className="m-auto w-[min(440px,calc(100vw-24px))] overflow-hidden rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/60">
      <div className="relative bg-mocha-tint px-6 pb-5 pt-7 text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          {["🎉", "✨", "🐾", "⭐", "🎊", "✨"].map((e, i) => (
            <span key={i} className="absolute text-2xl motion-safe:animate-bounce" style={{ left: `${8 + i * 16}%`, top: `${i % 2 ? 14 : 4}%`, animationDelay: `${i * 0.15}s` }}>{e}</span>
          ))}
        </div>
        <p className="relative text-sm font-bold text-mocha-deep">{up ? "레벨 업!" : got.length ? "새 친구가 왔어요!" : "레벨 보상"}</p>
        <h2 id="levelup-title" className="relative mt-1 text-4xl font-black tabular-nums">{up ? `Lv.${level} 달성` : got.length ? "캐릭터를 얻었어요" : `발자국 ${bonus}개`}</h2>
        {up && <LevelBar earned={earned} className="relative mx-auto mt-4 max-w-72 text-sm" />}
      </div>

      {got.length > 0 && (
        <div className="px-6 pt-5">
          <p className="text-center text-sm font-bold text-ink-soft">{up ? `Lv.${level}에서 캐릭터를 얻었어요!` : `레벨에 맞춰 캐릭터 ${got.length}명을 받았어요!`}</p>
          {one ? (
            <div className="mt-3 flex items-center gap-4 rounded-2xl bg-cream p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {one.image ? <img src={one.image} alt="" className="h-28 w-28 shrink-0 object-contain motion-safe:animate-[pulse_1.6s_ease-in-out_2]" /> : <span aria-hidden="true" className="text-5xl">🥚</span>}
              <div className="min-w-0">
                <b className="block text-xl">{one.name}</b>
                <span className="text-sm text-mute">{one.job}</span>
                {one.say && <p className="mt-1.5 text-sm font-semibold text-mocha-deep">“{one.say}”</p>}
              </div>
            </div>
          ) : (
            <ul className="mt-3 grid grid-cols-3 gap-2">
              {got.map((c) => (
                <li key={c.id} className="rounded-2xl bg-cream p-2 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.image ? <img src={c.image} alt="" className="mx-auto h-20 w-20 object-contain" /> : <span aria-hidden="true" className="text-4xl">🥚</span>}
                  <b className="block text-sm">{c.name}</b>
                  <span className="block truncate text-xs text-mute">{c.job}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {bonus > 0 && <p className="mx-6 mt-5 rounded-2xl bg-cream px-4 py-3 text-center text-sm font-semibold">🐾 이 레벨의 캐릭터는 이미 가지고 있어서 대신 발자국 <b>{bonus}개</b>를 받았어요!</p>}

      <div className="flex gap-2 p-6">
        {got.length > 0 && <Link href="/me/characters" onClick={() => ref.current?.close()} className="flex-1 rounded-full bg-ink px-4 py-3 text-center text-sm font-bold text-white hover:bg-mocha-deep">내 캐릭터 보러 가기</Link>}
        <button type="button" autoFocus onClick={() => ref.current?.close()} className={`rounded-full px-5 py-3 text-sm font-bold ${got.length ? "bg-gardenia text-ink" : "flex-1 bg-ink text-white hover:bg-mocha-deep"}`}>{got.length ? "닫기" : "좋아요!"}</button>
      </div>
    </dialog>
  );
}
