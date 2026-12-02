"use client";

// 메인의 「같이 공부하기 마을」 바로가기 (2026-12-02 회원 의견).
// 로그인 전이면 로그인 화면을 거쳐 마을로 온다(마을 화면이 로그인 화면으로 보낸다).
// 로그인했는데 마을이 닫혀 있는 사람(관리자가 열어 두지 않음)에게는 보이지 않는다.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { accountStatus } from "@/lib/auth/statusStore";

export default function VillageEntry() {
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  if (status?.signedIn && !status.game) return null;
  const href = status && !status.signedIn ? "/login?next=%2Fspace" : "/space";
  return (
    <Link href={href} className="group mt-4 flex flex-col gap-4 overflow-hidden rounded-2xl border border-line bg-ink p-6 text-white transition-colors hover:border-mocha sm:flex-row sm:items-center sm:p-7">
      <span aria-hidden="true" className="text-5xl">🏡</span>
      <span className="flex-1">
        <span className="block text-xl font-bold sm:text-2xl">같이 공부하기 마을</span>
        <span className="mt-1 block text-sm leading-6 text-white/80">내 캐릭터로 들어가 친구들과 함께 집중하고, 강아지 퀴즈·퀴즈 대결로 발자국을 모아요.</span>
      </span>
      <span className="w-fit shrink-0 rounded-full bg-mocha px-5 py-3 text-sm font-bold text-white transition-transform group-hover:translate-x-0.5">
        {status && !status.signedIn ? "로그인하고 마을 가기 →" : "마을로 가기 →"}
      </span>
    </Link>
  );
}
