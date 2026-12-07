"use client";

// 결과물 게시판 첫 화면(CLS-64 · 2026-12-07 사용자 「결과물 게시판도 과정별로 보이게 해줘」).
// 내 강의실과 같은 수업 목록(이 브라우저 참여 기록 + 계정 저장 + 이 브라우저에서 연 강사 수업 + 마지막 수업)을
// 과정 → 차시 → 수업 → 실습으로 묶는다. 실습을 누르면 그 수업의 실습 창(가이드 · 결과물)이 열린다.

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { mergeJoins, readJoinedClasses, type AccountJoin, type JoinedClass, type MergedJoin } from "@/lib/live/joined";
import { dayText, useGroups, useMines } from "@/lib/live/myClasses";
import { useLastSession } from "@/lib/lastSession";
import { useDeckState } from "@/lib/lecture/useDeck";
import { CourseGroup } from "@/components/me/CourseHeader";
import LabPanel from "@/components/lecture/LabPanel";

type Row = Pick<MergedJoin, "code" | "title" | "responderIds" | "lastAt">;

/** 이 브라우저에서 강사로 연 수업 코드(강사 열쇠가 있는 수업) */
function teacherCodes(): string[] {
  const out: string[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) ?? "";
      if (k.startsWith("classflow:teacher:")) out.push(k.slice("classflow:teacher:".length));
    }
  } catch { /* 무시 */ }
  return out.filter((c) => /^[A-Za-z0-9_-]{1,64}$/.test(c));
}

export default function CourseBoards({ account }: { account: AccountJoin[] | null }) {
  const last = useLastSession();
  const [local, setLocal] = useState<{ joined: JoinedClass[]; teacher: string[] } | null>(null);
  // localStorage는 그린 뒤에 읽는다(서버 렌더와 어긋나지 않게)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setLocal({ joined: readJoinedClasses(), teacher: teacherCodes() }); }, []);

  const list = useMemo<Row[] | null>(() => {
    if (!local) return null;
    const rows: Row[] = mergeJoins(local.joined, account ?? []);
    const have = new Set(rows.map((r) => r.code));
    // 학생으로 참여한 기록이 없는 수업(강사로 연 수업 · 마지막으로 본 수업)은 결과물 수만 본다
    for (const code of [last, ...local.teacher]) {
      if (code && !have.has(code)) { rows.push({ code, title: "", responderIds: ["viewer"], lastAt: "" }); have.add(code); }
    }
    return rows.slice(0, 40);
  }, [local, account, last]);

  const shown = useMemo(() => list ?? [], [list]);
  const { loaded, ready } = useMines(shown);
  const groups = useGroups(shown, loaded);
  const [open, setOpen] = useState<{ code: string; slideNo: number } | null>(null);

  const withBoards = groups
    .map((g) => ({ ...g, items: g.items.filter((c) => { const l = loaded[c.code]; return l?.status === "ok" && l.mine.boards.length > 0; }) }))
    .filter((g) => g.items.length > 0);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <p className="eyebrow">결과물 게시판</p>
      <h1 className="mt-3 text-3xl font-bold text-ink">과정별 실습 결과물</h1>
      <p className="mt-2 text-ink-soft">내가 들어간 수업의 실습을 과정 → 차시 → 수업 순서로 모았어요. 실습을 누르면 가이드를 보고 결과물을 올릴 수 있어요.</p>

      <div className="mt-8 overflow-hidden rounded-2xl border border-line-strong bg-paper">
        {list === null || !ready ? (
          <p className="px-5 py-5 text-sm text-mute">불러오는 중…</p>
        ) : withBoards.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <p className="font-bold text-ink">아직 실습이 있는 수업이 없어요</p>
            <p className="mt-2 text-sm text-ink-soft">강사님이 알려 준 참여 코드나 QR로 수업에 들어오면, 그 수업의 실습 게시판이 여기에 모여요.</p>
            <Link href="/" className="mt-4 inline-block rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-white hover:bg-mocha-deep">수업 들어가기</Link>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {withBoards.map((g) => (
              <li key={g.key}>
                <CourseGroup id={g.key} place={g.place} count={g.items.length}>
                <ul className="divide-y divide-line border-t border-line">
                  {g.items.map((c) => {
                    const l = loaded[c.code];
                    const mine = l?.status === "ok" ? l.mine : null;
                    if (!mine) return null;
                    const place = mine.place ?? null;
                    return (
                      <li key={c.code} className={place ? "py-4 pl-9 pr-5 sm:pl-12" : "px-5 py-4"}>
                        <div className={place ? "border-l-2 border-mocha/40 pl-3" : ""}>
                          {place && (
                            <p className="text-xs text-mute">
                              <span className="font-semibold text-mocha">차시 {dayText(place.day)}</span>
                              {" · "}
                              {place.dayHref ? <Link href={place.dayHref} className="hover:text-mocha hover:underline">{place.dayTitle} ›</Link> : place.dayTitle}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-x-3">
                            <p className="min-w-0 flex-1 text-[15px] font-bold text-ink">{mine.title || c.title || "제목 없는 수업"}</p>
                            <Link href={`/student/${encodeURIComponent(c.code)}?review=1`} className="text-xs font-medium text-mocha hover:underline">수업 화면 ›</Link>
                          </div>
                        </div>
                        <ul className="mt-3 grid gap-2 md:grid-cols-2">
                          {mine.boards.map((b) => (
                            <li key={b.slideNo} className="flex items-stretch gap-1.5">
                              <button type="button" onClick={() => setOpen({ code: c.code, slideNo: b.slideNo })}
                                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-line bg-cream px-3.5 py-3 text-left transition-colors hover:border-mocha">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mocha-tint text-sm font-bold text-mocha-deep">{b.labNo ?? "·"}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate text-sm font-medium text-ink">{b.title}</span>
                                  <span className="mt-0.5 block text-xs text-mute">결과물 {b.count}개 · 보기·올리기</span>
                                </span>
                                <span aria-hidden className="shrink-0 text-mute">→</span>
                              </button>
                              {/* 움직이는 교안 수업은 가이드가 교안 장에 있다 — 그 장을 혼자 넘겨 보기로 연다 */}
                              {mine.pdfUrl?.startsWith("/lectures/") && (
                                <Link href={`/student/${encodeURIComponent(c.code)}?review=1&p=${b.slideNo}`} className="flex shrink-0 items-center rounded-xl border border-line bg-paper px-2.5 text-xs font-medium text-ink-soft hover:border-mocha hover:text-mocha">가이드</Link>
                              )}
                            </li>
                          ))}
                        </ul>
                      </li>
                    );
                  })}
                </ul>
                </CourseGroup>
              </li>
            ))}
          </ul>
        )}
      </div>

      {open && <OpenLab code={open.code} slideNo={open.slideNo} onClose={() => setOpen(null)} />}
    </main>
  );
}

/** 고른 수업의 실습 창. 그 수업의 실습 장과 결과물을 받아 와서 연다 */
function OpenLab({ code, slideNo, onClose }: { code: string; slideNo: number; onClose: () => void }) {
  const { deck, posts } = useDeckState(code);
  const slide = deck?.slides.find((s) => s.slideNo === slideNo) ?? null;
  if (!slide) return null;
  return <LabPanel sessionId={code} slide={slide} posts={posts} role="student" startOn={slide.guide ? "guide" : "gallery"} onClose={onClose} />;
}
