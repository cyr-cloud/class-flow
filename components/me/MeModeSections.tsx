"use client";

// 마이페이지를 「학생」「강사」 두 구역으로 나눈다(2026-12-14 사용자 「마이페이지에서도 학생이랑 강사 모드를 별도로 보여 주면 좋겠어, 어떤 게 강사 기능인지 학생 기능인지 헷갈려」).
// 바로 가기는 상단 두 번째 줄과 같은 목록(lib/nav/tabs.ts)을 쓴다. 상단 강사|학생 모드의 구역 하나만 보인다(강사 구역은 강사 인증자만).

import Link from "next/link";
import type { ReactNode } from "react";
import { useLastSession } from "@/lib/lastSession";
import { useChosenRole } from "@/lib/nav/role";
import { navTabs, type NavRole } from "@/lib/nav/tabs";

interface Props { teacher: boolean; game: boolean; student: ReactNode; teacherBody: ReactNode }

const TITLE: Record<NavRole, string> = { student: "학생", teacher: "강사" };
const NOTE: Record<NavRole, string> = { student: "수업을 듣고 혼자 연습할 때", teacher: "수업을 만들고 진행할 때" };

export default function MeModeSections({ teacher, game, student, teacherBody }: Props) {
  const session = useLastSession();
  const chosen = useChosenRole();
  // 2026-12-14 사용자 「강사면 강사 것만, 학생이면 학생 것만」: 지금 모드 구역 하나만 보여 준다
  const order: NavRole[] = [teacher ? chosen : "student"];
  return (
    <>
      {order.map((role) => {
        // 이 페이지 안에 있는 구역(내 강의실·내 수업)은 아래에 바로 보이므로 바로 가기에서 뺀다
        const tabs = navTabs(role, { session, game }).filter((t) => !t.href({ session, game }).startsWith("/me#"));
        return (
          <section key={role} aria-label={`${TITLE[role]} 기능`} className="mt-10">
            <div className="flex items-baseline gap-3 border-b border-line-strong pb-2">
              <h2 className="text-lg font-bold text-ink">{TITLE[role]}</h2>
              <p className="text-sm text-mute">{NOTE[role]}</p>
            </div>
            {tabs.length > 0 && (
              <ul className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
                {tabs.map((t) => (
                  <li key={t.id}>
                    <Link href={t.href({ session, game })} className="flex h-full items-start rounded-xl border border-line-strong bg-paper px-3 py-2 hover:border-mocha">
                      <span className="min-w-0"><b className="block truncate text-sm text-ink">{t.label}</b><span className="block truncate text-[11px] text-mute">{t.blurb}</span></span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {role === "student" ? student : teacherBody}
          </section>
        );
      })}
    </>
  );
}
