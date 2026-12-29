"use client";

// 앱 공통 상단 바. 모든 화면에 고정으로 붙는다.
// 수업 중에 강사 화면 ↔ 학생 화면 ↔ 게시판을 자주 오가므로, 그 셋을 항상 한 번에 누를 수 있게 둔다.

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { notePage } from "@/lib/space/villageExit";
import { rememberSession, useLastSession } from "@/lib/lastSession";
import { useDeckState } from "@/lib/lecture/useDeck";
import HeaderAccount from "./HeaderAccount";
import AppModeButtons from "./pwa/AppModeButtons";
import { accountStatus } from "@/lib/auth/statusStore";
import { chooseRole, useChosenRole } from "@/lib/nav/role";
import { navTabs, roleOfPath } from "@/lib/nav/tabs";

export default function AppHeader() {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  // 마을 「나가기」가 돌아올 화면을 적어 둔다(GAME-201)
  useEffect(() => { notePage(pathname + window.location.search); }, [pathname]);
  const lastSession = useLastSession();

  // 지금 보고 있는 세션 (URL에서). 없으면 마지막으로 열었던 세션을 쓴다.
  const match = pathname.match(/^\/(teacher|student)\/([^/]+)/);
  const role = match?.[1] as "teacher" | "student" | undefined;
  // 강사|학생 모드(2026-12-14 사용자 「강사 인증한 사람만 강사 탭으로 보여 주면 되잖아」).
  // 강사 인증(강사·관리자 역할)이면 전환이 보이고, 경로로 안 정해지는 화면에서는 마지막 선택(처음엔 강사)을 따른다.
  // 그 밖의 회원·비로그인은 전환을 숨기고 늘 학생이다.
  const status = useSyncExternalStore(accountStatus.subscribe, accountStatus.read, accountStatus.server);
  const canTeach = !!status?.teacher;
  const chosen = useChosenRole();
  const headerRole = canTeach ? (roleOfPath(pathname) ?? chosen) : "student";
  const sessionId = match?.[2] ?? lastSession;
  const tabs = navTabs(headerRole, { session: sessionId, game: !!status?.game });

  // 결과물은 수업 안에 담겨 있다 — 실습 슬라이드에서 바로 열린다.
  // 세션은 계속 구독해 둔다: 역할을 바꿔도 같은 수업으로 이어가야 한다.
  const { deck } = useDeckState(sessionId);

  // 교안이 실린 수업만 기억한다 — 없는 코드·막힌 새 수업(CLS-68)이 「세션」 칸에 남지 않게
  const here = match?.[2];
  useEffect(() => {
    if (here && deck) rememberSession(here);
  }, [here, deck]);

  // 모드 전환(2026-12-14): 마이페이지·첫 화면처럼 모드가 경로로 안 정해지는 화면에서는 그 자리에서 모드만 바꾼다(두 번째 줄 탭·마이페이지 구역이 바뀐다).
  // 강사 화면에서 학생으로, 배움 오솔길·학생 화면에서 강사로 바꿀 때만 그 모드 화면으로 옮긴다.
  // 수업 중(강사·학생 화면)이면 같은 수업의 반대쪽 화면으로, 아니면 「내 수업」/첫 화면으로 간다 (CLS-40)
  const fixed = roleOfPath(pathname);
  const openTeacher = () => {
    chooseRole("teacher");
    if (fixed === "student") router.push(role && sessionId ? `/teacher/${sessionId}` : "/me/courses");
  };
  const openStudent = () => {
    chooseRole("student");
    if (fixed === "teacher") router.push(role && sessionId ? `/student/${sessionId}` : "/practice");
  };

  const roleButton = (active: boolean) =>
    `rounded-full px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha ${
      active ? "bg-white text-ink" : "text-white/60 hover:text-white"
    }`;

  return (
    // 이름표 줄. 수업 내내 위에 붙어 있으므로 여기가 이 앱의 얼굴이다
    <header className="app-header sticky top-0 z-40 border-b border-line-strong bg-ink text-white">
      <div className="page-x flex h-14 items-center gap-1">
        <AppModeButtons />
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
          {canTeach && <div role="group" aria-label="강사와 학생 화면 전환" className="flex shrink-0 items-center rounded-full bg-white/10 p-1">
            <button type="button" onClick={openTeacher} aria-pressed={headerRole === "teacher"} className={roleButton(headerRole === "teacher")}>
              강사
            </button>
            <button type="button" onClick={openStudent} aria-pressed={headerRole === "student"} className={roleButton(headerRole === "student")}>
              학생
            </button>
          </div>}
          {/* 강사 인증이 없는 회원은 전환 대신 눌리지 않는 꼬리표(2026-12-16 사용자 「토글 대신 학생용 화면입니다 이런거 띄워주는게 낫지않나」). 비로그인은 비워 둔다 */}
          {!canTeach && status?.signedIn && <span className="shrink-0 select-none rounded-full bg-white/[0.06] px-3 py-1.5 text-xs text-white/55">학생용 화면</span>}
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
      {/* 두 번째 줄: 지금 모드(강사|학생)의 기능 탭. 목록은 lib/nav/tabs.ts 한 곳에만 둔다. 좁은 화면은 가로로 밀어 본다 */}
      <nav aria-label={headerRole === "teacher" ? "강사 메뉴" : "학생 메뉴"} className="border-t border-white/10 bg-ink">
        <ul className="page-x flex h-10 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
          <li className="mr-1 shrink-0 text-[11px] font-bold uppercase tracking-widest text-white/40">{headerRole === "teacher" ? "강사" : "학생"}</li>
          {tabs.map((t) => {
            const on = t.match(pathname);
            return (
              <li key={t.id} className="shrink-0">
                <Link href={t.href({ session: sessionId, game: !!status?.game })} aria-current={on ? "page" : undefined}
                  className={`flex items-center whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-mocha ${on ? "bg-white/15 text-white" : "text-white/65 hover:text-white"}`}>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}

