"use client";

// 메인 제목 옆 「같이 공부하기 마을」 단추 (2026-12-02 사용자 결정: 마을로 가기는 여기 하나만).
// 로그인 전이면 로그인을 거쳐 마을로. 로그인했지만 마을이 닫힌 회원에게는 보이지 않는다.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { accountStatus } from "@/lib/auth/statusStore";

export default function VillageButton() {
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  if (status?.signedIn && !status.game) return null;
  const guest = !!status && !status.signedIn;
  return (
    <Link href={guest ? "/login?next=%2Fspace" : "/space"}
      className="group flex w-full items-center gap-4 rounded-3xl border border-line-strong bg-ink p-5 text-white transition-colors hover:bg-[#33261d] sm:p-6 md:w-80">
      <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10 text-3xl">🏡</span>
      <span className="min-w-0 flex-1">
        <span className="block text-lg font-bold">같이 공부하기 마을</span>
        <span className="mt-0.5 block text-sm text-white/70">내 캐릭터로 모여 집중하고 발자국 모으기</span>
        <span className="mt-2 inline-block rounded-full bg-mocha px-3 py-1 text-xs font-bold transition-transform group-hover:translate-x-0.5">{guest ? "로그인하고 마을 가기 →" : "마을로 가기 →"}</span>
      </span>
    </Link>
  );
}
