"use client";

// 광장 게시판 (GAME-71). 공지사항과 이번 달 명예의 전당(참여 MVP · 꼬마 AI 사냥꾼 · 대결왕 · 집중왕, 상위 3명).
// 관리자는 여기서 공지를 쓰고 지운다(DB 함수가 다시 확인한다). 「방명록」 탭(GAME-210)은 GuestbookPanel.

import { useEffect, useRef, useState } from "react";
import { noticePage, noticePages } from "@/lib/space/noticePage";
import GuestbookPanel from "./GuestbookPanel";
import MatePosts from "./MatePosts";

export interface BoardData { month: number; notices: { id: number; body: string; at: string }[]; mvp: Record<"study" | "catch" | "duel", MvpRow[]> & { focus?: MvpRow[]; case?: MvpRow[] } }
/** rank: 같은 수치면 같은 등수(1·1·3, GAME-127). 예전 DB면 없어서 줄 순서로 센다 */
export interface MvpRow { name: string; value: number; rank?: number; /** 명탐정만: 해결한 사건 수, 틀린 답, 힌트(GAL-16) */ cases?: number; miss?: number; hint?: number }

/** 탭마다 아래 설명이 바뀐다(2026-12-04 「설명은 탭에 맞게 바뀌는 게 낫지 않나」) */
type MvpKind = "study" | "catch" | "duel" | "focus" | "case";
const MVP: { key: MvpKind; title: string; unit: string; about: string }[] = [
  { key: "study", title: "🏅 참여 MVP", unit: "경험치", about: "출석, 강아지 퀴즈, 작전본부 의뢰로 이번 달에 쌓은 경험치 순위예요. 전체 레벨 순위는 사이트 「레벨 랭킹」에서 볼 수 있어요." },
  { key: "catch", title: "✨ 꼬마 AI 사냥꾼", unit: "번 잡음", about: "마을에 가끔 나타나는 꼬마 AI를 가까이 가서 잡은 횟수 순위예요." },
  { key: "duel", title: "⚔️ 대결왕", unit: "승", about: "마을에서 다른 친구와 퀴즈 대결을 해서 이긴 횟수 순위예요." },
  { key: "focus", title: "⏱️ 집중왕", unit: "분", about: "마을에서 「📖 집중하기」로 끝까지(또는 끝내기 전까지) 집중한 시간 순위예요." },
  { key: "case", title: "🗂️ 명탐정", unit: "점", about: "이번 달에 처음 해결한 사건의 점수를 모두 더한 순위예요. 사건 하나는 난이도마다 100점에서, 틀린 답과 힌트는 하나에 5%, 넘어간 퍼즐은 10%씩 빠져요. 해결하면 절반은 꼭 받아요. 같은 달에 다시 풀면 점수를 올릴 수 있고(난이도마다 90점까지), 더 높은 점수가 남아요." },
];
const MEDAL = ["🥇", "🥈", "🥉"];
/** 집중 분 → 「2시간 5분」 */
const minutes = (n: number) => (n >= 60 ? `${Math.floor(n / 60)}시간${n % 60 ? ` ${n % 60}분` : ""}` : `${n}분`);
const DAY = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });

async function post<T>(body: object): Promise<T> {
  const r = await fetch("/api/space/board", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
  const d = await r?.json().catch(() => null);
  if (!r?.ok) throw Error(typeof d?.message === "string" ? d.message : "연결하지 못했어요. 잠시 뒤 다시 해 주세요.");
  return d as T;
}

export default function BoardDialog({ data, admin, onChange, onClose }: { data: BoardData | null; admin: boolean; onChange: (d: BoardData) => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"notice" | "mate" | "guest" | "fame">("notice");
  const [kind, setKind] = useState<MvpKind>("study");
  const [pageWant, setPage] = useState(1);
  const pages = noticePages(data?.notices.length ?? 0);
  const page = Math.min(pageWant, pages); // 지워서 쪽이 줄면 마지막 쪽으로
  useEffect(() => { ref.current?.showModal(); }, []);
  const act = async (body: object) => {
    setBusy(true); setError("");
    try { onChange((await post<{ board: BoardData }>(body)).board); setDraft(""); } catch (e) { setError((e as Error).message); }
    setBusy(false);
  };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="board-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[88dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between bg-[#f3e6d3] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">중앙 광장</p>
          <h2 id="board-title" className="mt-1 text-2xl font-bold">📋 마을 게시판</h2>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      {!data && <p className="px-6 py-8 text-center text-sm text-mute">게시판을 불러오는 중…</p>}
      {data && (
        <>
          {/* 안쪽을 탭으로 나눈다(2026-12-02 사용자 요청: 닉네임이 잘리지 않게) */}
          <div role="tablist" aria-label="게시판" className="flex flex-wrap gap-1 border-b border-line px-4 pt-3">
            {([["notice", "📢 공지사항"], ["mate", "🤝 룸메 구해요"], ["guest", "✍️ 방명록"], ["fame", `🏆 ${data.month}월 명예의 전당`]] as const).map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
                className={`rounded-t-xl px-4 py-2 text-sm font-bold ${tab === k ? "bg-mocha-tint text-ink" : "text-mute hover:text-ink"}`}>{label}</button>
            ))}
          </div>
          {tab === "notice" ? (
            <section role="tabpanel" aria-label="공지사항" className="px-6 py-5">
              {data.notices.length === 0 && <p className="text-sm text-mute">아직 공지가 없어요.</p>}
              {/* 게시판 글 목록처럼: 번호 · 내용 · 날짜 · (관리자) 지우기 칸을 나눈다(2026-12-02 사용자 요청) */}
              {data.notices.length > 0 && (
                <table className="w-full table-fixed border-collapse text-sm">
                  <thead>
                    <tr className="border-y-2 border-ink/80 text-xs text-ink-soft">
                      <th scope="col" className="w-10 py-2 font-semibold">번호</th>
                      <th scope="col" className="py-2 text-left font-semibold">내용</th>
                      <th scope="col" className="w-14 py-2 font-semibold">날짜</th>
                      {admin && <th scope="col" className="w-16 py-2 font-semibold">관리</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {noticePage(data.notices, page).map(({ notice: n, no }) => (
                      <tr key={n.id} className="border-b border-line align-top">
                        <td className="py-3 text-center tabular-nums text-mute">{no}</td>
                        <td className="whitespace-pre-wrap break-words py-3 pr-2 leading-6">{n.body}</td>
                        <td className="py-3 text-center text-xs tabular-nums text-mute">{DAY.format(new Date(n.at))}</td>
                        {admin && (
                          <td className="py-2.5 text-center">
                            <button type="button" disabled={busy} onClick={() => { if (confirm("이 공지를 지울까요?")) void act({ do: "delete", id: n.id }); }}
                              className="rounded-full border border-[#e0392b] px-2.5 py-1 text-xs font-bold text-[#b3261e] hover:bg-[#e0392b] hover:text-white disabled:opacity-40">지우기</button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {pages > 1 && (
                <nav aria-label="공지 쪽" className="mt-3 flex flex-wrap items-center justify-center gap-1">
                  <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)} className="rounded-full px-3 py-1 text-sm text-ink-soft hover:bg-gardenia disabled:opacity-30">‹ 이전</button>
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <button key={p} type="button" aria-current={p === page ? "page" : undefined} onClick={() => setPage(p)}
                      className={`h-8 min-w-8 rounded-full px-2 text-sm tabular-nums ${p === page ? "bg-ink font-bold text-white" : "text-ink-soft hover:bg-gardenia"}`}>{p}</button>
                  ))}
                  <button type="button" disabled={page === pages} onClick={() => setPage(page + 1)} className="rounded-full px-3 py-1 text-sm text-ink-soft hover:bg-gardenia disabled:opacity-30">다음 ›</button>
                </nav>
              )}
              {admin && (
                <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) void act({ do: "add", body: draft }); }}>
                  <input value={draft} maxLength={300} onChange={(e) => setDraft(e.target.value)} placeholder="새 공지 (관리자)" aria-label="새 공지"
                    className="min-w-0 flex-1 rounded-full border border-line-strong bg-paper px-4 py-2 text-sm" />
                  <button type="submit" disabled={busy || !draft.trim()} className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-white disabled:opacity-40">올리기</button>
                </form>
              )}
              {error && <p role="alert" className="mt-2 text-sm text-mocha-deep">{error}</p>}
            </section>
          ) : tab === "guest" ? <GuestbookPanel /> : tab === "mate" ? <MatePosts /> : (
            <section role="tabpanel" aria-label="명예의 전당" className="px-6 py-5">
              <div role="tablist" aria-label="상 종류" className="flex flex-wrap gap-1.5">
                {MVP.map((m) => (
                  <button key={m.key} type="button" role="tab" aria-selected={kind === m.key} onClick={() => setKind(m.key)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-bold ${kind === m.key ? "bg-ink text-white" : "bg-gardenia text-ink hover:bg-mocha-tint"}`}>{m.title}</button>
                ))}
              </div>
              {(() => {
                const m = MVP.find((x) => x.key === kind)!, rows = data.mvp[kind] ?? [];
                return rows.length === 0
                  ? <p className="mt-4 rounded-2xl bg-cream px-5 py-8 text-center text-sm text-ink-soft">아직 없어요. 이번 달 첫 주인공이 되어 보세요!</p>
                  : (
                    <ol className="mt-4 grid gap-2">
                      {rows.map((r, i) => (
                        <li key={i} className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${(r.rank ?? i + 1) === 1 ? "bg-[#fff4d6]" : "bg-cream"}`}>
                          <span aria-hidden="true" className="text-2xl">{MEDAL[(r.rank ?? i + 1) - 1]}</span>
                          <b className="min-w-0 flex-1 break-all text-base">{r.name}{r.cases !== undefined && <span className="block text-xs font-normal text-ink-soft">{r.cases}건 해결, 틀린 답 {r.miss ?? 0}번, 힌트 {r.hint ?? 0}번</span>}</b>
                          <span className="shrink-0 text-sm font-semibold tabular-nums text-ink-soft">{m.key === "focus" ? minutes(r.value) : `${r.value} ${m.unit}`}</span>
                        </li>
                      ))}
                    </ol>
                  );
              })()}
              <p className="mt-3 rounded-xl bg-[#fff4d6] px-3 py-2 text-xs font-semibold text-ink">🎁 매달 부문별로 1위 1,000개, 2위 500개, 3위 300개를 선물해요(같은 수치면 같은 등수)! 다음 달 1일에 발자국 내역으로 들어와요.</p>
              <p className="mt-2 text-xs text-mute">{MVP.find((x) => x.key === kind)!.about} 매달 1일에 초기화돼요.</p>
            </section>
          )}
        </>
      )}
    </dialog>
  );
}
