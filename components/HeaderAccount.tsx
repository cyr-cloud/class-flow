"use client";

// 상단 바 오른쪽 계정 버튼: 로그인 전 「로그인」, 로그인 뒤 프로필과 닉네임(마이페이지로 감), 관리자는 「관리자」도.
// 모든 화면에 둔다(2026-11-26 사용자 결정). 로그인 화면에서만 뺀다.
// 학생 수업 화면에서는 「마이페이지」·「관리자」를 새 탭으로 열어 수업 화면이 닫히지 않게 한다.
// 「로그인」은 끝나면 next로 같은 수업에 돌아오므로 같은 탭(새 탭이면 응답자 식별자가 새로 생겨 한 학생이 두 명으로 세어진다).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { accountStatus, type AccountStatus as Status } from "@/lib/auth/statusStore";
import { PROFILE_CHANGED, myCharacter } from "@/lib/characters/mine";
import { eggHint, showEggHint } from "@/lib/profile/firstStep";
import HeaderBell from "./notices/HeaderBell";
import HeaderFootprints from "./HeaderFootprints";

const HIDDEN = /^\/(login|auth)(\/|$)/;
const IN_CLASS = /^\/student(\/|$)/;

export function accountHidden(pathname: string) {
  return HIDDEN.test(pathname);
}

// 학생 수업 중이면 계정 화면을 새 탭으로 연다.
export function opensInNewTab(pathname: string) {
  return IN_CLASS.test(pathname);
}

const linkClass =
  "rounded-full px-3 py-1.5 text-sm font-medium text-white/75 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha";

export default function HeaderAccount() {
  const pathname = usePathname() ?? "/";
  const hidden = accountHidden(pathname);
  const [status, setStatus] = useState<Status | null>(null);

  // 화면을 옮길 때마다 다시 확인한다(로그인·로그아웃 직후 바로 바뀌게).
  useEffect(() => {
    if (hidden) return;
    let active = true;
    const take = (s: Status | null) => {
      if (!active) return;
      setStatus(s);
      accountStatus.write(s);
      if (!s?.signedIn) myCharacter.clear();
    };
    const load = () => fetch("/api/auth/status", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(take).catch(() => take(null));
    const changed = () => { void load(); void myCharacter.load(true); };
    void load();
    window.addEventListener(PROFILE_CHANGED, changed);
    return () => { active = false; window.removeEventListener(PROFILE_CHANGED, changed); };
  }, [pathname, hidden]);

  // 캐릭터를 쓸 수 있으면 대표 캐릭터, 아니면 닉네임 첫 글자 (GAME-46)
  const face = useSyncExternalStore(myCharacter.subscribe, myCharacter.read, myCharacter.server);
  const waiting = useSyncExternalStore(myCharacter.subscribe, myCharacter.egg, myCharacter.eggServer);
  const [hintClosed, setHintClosed] = useState(false);
  const game = !!status?.game;
  useEffect(() => { if (game && !hidden) void myCharacter.load(); }, [game, hidden]);

  if (hidden || !status?.enabled) return null;
  if (!status.signedIn) {
    return (
      <Link href={`/login?next=${encodeURIComponent(pathname)}`} className={`${linkClass} bg-white/10 text-white`}>
        로그인
      </Link>
    );
  }
  // 첫 알을 아직 열지 않은 사람에게 마이페이지를 알려 준다 (ONB-03)
  const egg = game && waiting;
  const hint = egg && showEggHint(pathname) && !hintClosed && !eggHint.closed();
  const newTab = opensInNewTab(pathname) ? { target: "_blank", rel: "noopener" } : {};
  return (
    <div className="flex items-center gap-1">
      {status.game && <HeaderFootprints pathname={pathname} newTab={newTab} />}
      {status.game && <HeaderBell />}
      {/* 레벨 랭킹(GAME-144). 휴대폰 폭에서는 자리가 모자라 마이페이지 안의 칸으로 간다 */}
      {status.game && <Link href="/ranking" {...newTab} aria-label="레벨 랭킹" title="레벨 랭킹" className="hidden h-9 w-9 items-center justify-center rounded-full text-lg transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha sm:flex">🏆</Link>}
      {/* 휴대폰 폭에서는 자리가 모자라 「관리자」는 마이페이지 안의 버튼으로 간다 */}
      {status.admin && <Link href="/admin" {...newTab} className={`${linkClass} hidden sm:inline-flex`}>관리자</Link>}
      <div className="relative">
      <Link href="/me" {...newTab} aria-label={`${status.nickname ? `${status.nickname} 마이페이지` : "마이페이지"}${egg ? " · 첫 캐릭터 알이 도착했어요" : ""}`} className="relative flex items-center gap-2 rounded-full py-1 pl-1 pr-1 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha sm:pr-3">
        <span aria-hidden="true" className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-mocha text-[15px] font-bold text-white">
          {face
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={face.stand} alt="" onError={() => myCharacter.clear()} className="absolute left-1/2 top-0 w-[150%] max-w-none -translate-x-1/2" />
            : (status.nickname?.trim()[0] ?? "나")}
        </span>
        <span className="hidden max-w-[9em] truncate sm:inline">{status.nickname ?? "마이페이지"}</span>
        {egg && <span aria-hidden="true" className="absolute left-7 top-0.5 h-3 w-3 rounded-full border-2 border-ink bg-[#ff6b57]" />}
      </Link>
      {hint && (
        <div role="status" className="absolute right-0 top-[calc(100%+14px)] z-50 w-64 rounded-2xl border border-line-strong bg-paper p-4 text-left text-ink shadow-lg">
          <span aria-hidden="true" className="absolute -top-[7px] right-6 h-3 w-3 rotate-45 border-l border-t border-line-strong bg-paper" />
          <button type="button" aria-label="안내 닫기" onClick={() => { eggHint.close(); setHintClosed(true); }} className="absolute right-2 top-2 h-7 w-7 rounded-full text-sm text-mute hover:text-ink">✕</button>
          <p className="pr-6 text-[15px] font-bold">🥚 첫 캐릭터 알이 도착했어요!</p>
          <p className="mt-1 text-sm leading-relaxed text-ink-soft">마이페이지에서 알을 열면 함께 공부할 캐릭터를 만나요.</p>
          <Link href="/me" className="mt-3 block rounded-full bg-mocha px-4 py-2 text-center text-sm font-bold text-white hover:bg-mocha-deep">마이페이지로 가기 →</Link>
        </div>
      )}
      </div>
    </div>
  );
}
