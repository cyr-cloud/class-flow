"use client";

// 수업 화면 위 한 줄 「같이 공부하기 마을」 띠 (2026-12-02 사용자 요청: 단추 줄 대신 포인트 한 줄, 강사 화면에도).
// 학생은 같은 탭으로 간다(새 탭이면 한 학생이 두 명으로 세어진다). 강사는 수업 화면이 닫히지 않게 새 탭으로 연다.
// 마을을 쓸 수 있는 계정에만 보인다.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { accountStatus } from "@/lib/auth/statusStore";

export default function VillageStrip({ teacher = false }: { teacher?: boolean }) {
  const account = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  if (!account?.game) return null;
  return (
    <Link href="/space" {...(teacher ? { target: "_blank", rel: "noopener" } : {})}
      className="group mb-4 flex items-center gap-3 rounded-full border border-mocha/30 bg-mocha-tint py-1.5 pl-2 pr-2 text-sm text-ink transition-colors hover:border-mocha">
      <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper text-base">🏡</span>
      <span className="min-w-0 flex-1 truncate">
        <b className="font-bold">같이 공부하기 마을</b>
        <span className="text-ink-soft"> · {teacher ? "쉬는 시간에 학생들과 캐릭터로 만나요" : "쉬는 시간엔 내 캐릭터로 모여 같이 공부해요"}</span>
      </span>
      <span className="shrink-0 rounded-full bg-mocha px-3.5 py-1.5 text-xs font-bold text-white transition-transform group-hover:translate-x-0.5">
        {teacher ? "새 탭에서 마을 열기 ↗" : "마을 가기 →"}
      </span>
    </Link>
  );
}
