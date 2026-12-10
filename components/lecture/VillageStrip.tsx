"use client";

// 수업 화면 위 한 줄 「같이 공부하기 마을」 띠 (2026-12-02 사용자 요청: 단추 줄 대신 포인트 한 줄, 강사 화면에도).
// 강사·학생 모두 새 탭으로 연다: 수업 화면을 켜 둔 채 마을에 있을 수 있게(2026-12-02 사용자 요청).
// 마을 탭은 수업 응답자로 세지 않으므로 학생 수가 두 번 세어지지 않는다.
// 마을을 쓸 수 있는 계정에만 보인다.

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { accountStatus } from "@/lib/auth/statusStore";

export default function VillageStrip({ teacher = false }: { teacher?: boolean }) {
  const account = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  if (!account?.game) return null;
  // 수업 화면 머리 바로 아래, 화면 끝에서 끝까지 한 줄 띠(2026-12-07 사용자: 「마을은 상단에 전체 띠로 넣기로 했잖아」).
  // 강사·학생 화면 같은 자리·같은 모양. 안쪽 글자 줄은 본문과 같은 여백(page-x)에, 넓은 화면에선 오른쪽 떠 있는 카드 자리(page-rail)를 비운다(LAY-01).
  return (
    <div className="w-full border-b border-mocha/25 bg-mocha-tint">
      <Link href="/space" target="_blank" rel="noopener"
        className="page-x page-rail group flex items-center gap-3 py-2 text-sm text-ink">
        <span aria-hidden="true" className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-paper text-base">🏡</span>
        <span className="min-w-0 flex-1 truncate">
          <b className="font-bold">같이 공부하기 마을</b>
          <span className="text-ink-soft"> · {teacher ? "쉬는 시간에 학생들과 캐릭터로 만나요" : "쉬는 시간엔 내 캐릭터로 모여 같이 공부해요"}</span>
        </span>
        <span className="shrink-0 rounded-full bg-mocha px-3.5 py-1.5 text-xs font-bold text-white transition-transform group-hover:translate-x-0.5">
          새 탭에서 마을 열기 ↗
        </span>
      </Link>
    </div>
  );
}
