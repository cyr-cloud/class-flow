"use client";

// 앱 공통 상단 바. 모든 화면에 고정으로 붙는다.
// 수업 중에 강사 화면 ↔ 학생 화면 ↔ 게시판을 자주 오가므로, 그 셋을 항상 한 번에 누를 수 있게 둔다.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { rememberSession, useLastSession } from "@/lib/lastSession";
import { useDeckState } from "@/lib/lecture/useDeck";
import HeaderAccount from "./HeaderAccount";

export default function AppHeader() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const lastSession = useLastSession();

  // 지금 보고 있는 세션 (URL에서). 없으면 마지막으로 열었던 세션을 쓴다.
  const match = pathname.match(/^\/(teacher|student)\/([^/]+)/);
  const role = match?.[1] as "teacher" | "student" | undefined;
  const sessionId = match?.[2] ?? lastSession;

  // 결과물은 수업 안에 담겨 있다 — 실습 슬라이드에서 바로 열린다.
  // 세션은 계속 구독해 둔다: 역할을 바꿔도 같은 수업으로 이어가야 한다.
  const { deck } = useDeckState(sessionId);

  // 교안이 실린 수업만 기억한다 — 없는 코드·막힌 새 수업(CLS-68)이 「세션」 칸에 남지 않게
  const here = match?.[2];
  useEffect(() => {
    if (here && deck) rememberSession(here);
  }, [here, deck]);

  // 수업 중(강사·학생 화면)이면 같은 수업의 강사 화면으로, 아니면 「내 수업」(수업 만들기)으로 간다 (CLS-40)
  const openTeacher = () => router.push(role && sessionId ? `/teacher/${sessionId}` : "/me/courses");
  const openStudent = () => {
    if (sessionId) router.push(`/student/${sessionId}`);
    else router.push("/");
  };

  const roleButton = (active: boolean) =>
    `rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha ${
      active ? "bg-white text-ink" : "text-white/60 hover:text-white"
    }`;

  return (
    // 이름표 줄. 수업 내내 위에 붙어 있으므로 여기가 이 앱의 얼굴이다
    <header className="sticky top-0 z-40 border-b border-line-strong bg-ink text-white">
      <div className="page-x flex h-14 items-center gap-1">
        <Link
          href="/"
          aria-label="ClassFlow 첫 화면"
          className="mr-2 flex shrink-0 items-center gap-2 rounded-full transition-opacity hover:opacity-80 sm:mr-5"
        >
          {/* 파비콘과 같은 로고(app/icon.png를 96px로 줄인 것) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-96.webp" alt="" width={24} height={24} className="h-6 w-6 shrink-0" />
          <span className="hidden text-[17px] font-bold tracking-tight min-[420px]:inline">ClassFlow</span>
        </Link>

        <nav aria-label="수업 메뉴" className="flex min-w-0 items-center gap-1 sm:gap-3">
          <div role="group" aria-label="강사·학생 화면 전환" className="flex shrink-0 items-center rounded-full bg-white/10 p-1">
            <button type="button" onClick={openTeacher} aria-pressed={role === "teacher"} className={roleButton(role === "teacher")}>
              강사
            </button>
            <button type="button" onClick={openStudent} aria-pressed={role === "student"} className={roleButton(role === "student")}>
              학생
            </button>
          </div>
          {/* 빈칸 놀이터(PRAC-01, 2026-12-13 · 2026-12-14 사용자가 이름 「빈칸 놀이터」로 정함 — 코드뿐 아니라 프롬프트 채우기도 담을 예정). 로그인 회원만 — 비로그인은 로그인 화면으로 간다 */}
          <Link href="/practice" aria-current={pathname.startsWith("/practice") ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap ${roleButton(pathname.startsWith("/practice"))}`}>
            빈칸 놀이터
          </Link>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-3">
          {sessionId && (
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-xs text-white/50">세션</span>
              <span className="rounded-full bg-white/10 px-3 py-1 font-mono text-xs text-white/85">
                {sessionId}
              </span>
            </div>
          )}
          <HeaderAccount />
        </div>
      </div>
    </header>
  );
}

