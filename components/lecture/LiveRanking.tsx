"use client";
// 실시간 참여 랭킹 — 화면 오른쪽에 떠 있다 (2026-12-07 사용자 「참여도가 높은 학생들 랭킹을 오른쪽에 실시간으로」).
// 강사가 끄면(녹화 강의 등) 서버가 랭킹을 아예 내려주지 않아 강사·학생 모두 사라진다.
// 넓은 화면에선 펼쳐 두고, 좁은 화면에선 «🏆 랭킹» 버튼만 두었다가 눌러서 연다.
// CLS-107: 점수가 오르면 +N, 순위가 오르면 줄이 위로 미끄러지며 ▲N, 1등 줄 강조.
//          퀴즈 정답 공개 순간엔 「두근두근…」 잠깐 멈췄다가 바뀐 순위를 보여 준다(조별 퀴즈 리더보드와 같은 연출).
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import type { RankRow } from "@/lib/lecture/ranking";
import { rankChanges, type RankChange } from "@/lib/lecture/rankMotion";
import { emptyLive, liveClient } from "@/lib/live/client";
import { useDragMove } from "@/lib/ui/useDragMove";

const serverSnapshot = () => emptyLive;
const MEDALS = ["🥇", "🥈", "🥉"];
const WIDE = "(min-width: 1400px)";
const watchWide = (l: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener("change", l); return () => m.removeEventListener("change", l); };
const isWide = () => window.matchMedia(WIDE).matches;
const noWide = () => null;

/** inline: 발표 화면처럼 이미 오른쪽 칸이 있는 곳에 그대로 끼운다 (떠 있지 않고 접히지 않는다)
 *  docked: 학생 화면 오른쪽 열(떠 있는 칸)에 다른 카드와 위아래로 쌓는다 — 자리는 감싸는 쪽이 정한다(CLS-74) */
export default function LiveRanking({ sessionId, teacher = false, inline = false, docked = false }: { sessionId: string; teacher?: boolean; inline?: boolean; docked?: boolean }) {
  const subscribe = useCallback((l: () => void) => liveClient(sessionId).subscribe(l), [sessionId]);
  const snapshot = useCallback(() => liveClient(sessionId).snapshot(), [sessionId]);
  const state = useSyncExternalStore(subscribe, snapshot, serverSnapshot);
  const wide = useSyncExternalStore(watchWide, isWide, noWide);
  // 직접 펴거나 접기 전엔 화면 너비대로
  const [choice, setOpen] = useState<boolean | null>(null);
  const open = inline || (choice ?? wide);
  // 떠 있을 때(강사 화면)만 끌어서 옮긴다. 학생 화면은 오른쪽 열째로 옮긴다
  const move = useDragMove<HTMLElement>("cf-drag-ranking");
  const floating = !inline && !docked;

  const rows = useRankStage(state.ranking, !!state.session?.revealAnswer);
  const { changes, listRef } = useRankMotion(rows.shown);
  // 마을 캐릭터 얼굴 그림 — 열쇠만 내려오므로 주소는 따로 받는다 (서명 주소라 상태에 담지 않는다)
  const lookKeys = [...new Set((rows.shown ?? []).flatMap((r) => (r.look ? [r.look] : [])))].sort().join(",");
  const [faces, setFaces] = useState<Record<string, string>>({});
  useEffect(() => {
    const keys = lookKeys ? lookKeys.split(",").filter((k) => !(k in faces)) : [];
    if (!keys.length) return;
    let alive = true;
    fetch("/api/space/looks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ keys }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { looks?: Record<string, { stand: string }> } | null) => {
        if (!alive) return;
        // 못 받은 열쇠도 ""로 적어 둬서 다시 묻지 않는다
        setFaces((f) => ({ ...f, ...Object.fromEntries(keys.map((k) => [k, body?.looks?.[k]?.stand ?? ""])) }));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [lookKeys, faces]);

  if (!rows.shown || open === null) return null;

  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} ref={floating ? move.ref : undefined} style={floating ? move.style : undefined}
      className={`${docked ? "pointer-events-auto" : "fixed right-[max(var(--page-gutter),calc((100vw-var(--page-max))/2))] top-44 z-30"} rounded-full border border-line-strong bg-paper px-3 py-2 text-sm font-semibold text-ink shadow-sm hover:border-mocha`}>
      🏆 랭킹
    </button>
  );

  return (
    <aside aria-label="참여 랭킹" ref={floating ? move.ref : undefined} style={floating ? move.style : undefined} className={inline ? "hidden w-full rounded-xl border border-line bg-paper p-3 text-ink shadow-lg lg:block" : `${docked ? "pointer-events-auto w-full shrink-0" : "rail-fixed fixed top-44 z-30"} rounded-2xl border border-line-strong bg-paper p-4 shadow-md`}>
      <div className="mb-3 flex select-none items-center justify-between" {...(floating ? move.handle : {})}>
        <p className="text-sm font-bold text-ink">🏆 참여 랭킹 <span className="ml-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-tendril align-middle" aria-hidden /></p>
        {!inline && <button type="button" onClick={() => setOpen(false)} aria-label="랭킹 접기" className="rounded-full px-2 text-mute hover:bg-gardenia hover:text-ink">–</button>}
      </div>
      {rows.waiting && (
        <p className="mb-2 animate-pulse rounded-lg bg-rosetan-tint px-2 py-1 text-center text-xs font-bold text-rosetan-deep">💓 두근두근… 순위 집계 중</p>
      )}
      {rows.shown.length === 0 ? (
        <p className="text-xs leading-relaxed text-mute">퀴즈·설문에 답하거나 실습 결과물을 올리면 여기에 이름이 올라와요.</p>
      ) : (
        <ol className="space-y-1.5" ref={listRef}>
          {rows.shown.map((r) => (
            <li key={r.name} data-rank-name={r.name} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors ${r.me ? "bg-mocha-tint font-semibold text-mocha" : r.rank === 1 ? "bg-gardenia font-semibold text-ink ring-1 ring-mocha/40" : "text-ink"}`}>
              <span className="w-6 text-center tabular-nums">{MEDALS[r.rank - 1] ?? r.rank}</span>
              {r.look && faces[r.look]
                // eslint-disable-next-line @next/next/no-img-element -- 서명 주소라 이미지 최적화를 거치지 않는다
                ? <img src={faces[r.look]} alt="" className="h-7 w-7 shrink-0 rounded-full border border-line bg-gardenia object-cover object-top" />
                : <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gardenia text-xs font-bold text-mocha">{r.name.slice(0, 1)}</span>}
              <span className="min-w-0 flex-1 truncate">{r.name}{r.me && <span className="ml-1 text-xs">(나)</span>}</span>
              <Change c={changes.get(r.name)} />
              <span className="tabular-nums text-xs text-mute">{r.score}점</span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-3 border-t border-line pt-2 text-[11px] leading-snug text-mute">
        퀴즈 답 1 · 정답 +2 · 설문 1 · 실습 3{teacher ? " · 이름을 적은 학생만 · 녹화 수업은 머리말에서 끄기" : " · 같은 수업 모두에게 보여요 · 별명이어도 돼요"}
      </p>
    </aside>
  );
}

/** +N · ▲N 배지. 바뀐 순간에만 잠깐 뜬다 */
function Change({ c }: { c?: RankChange }) {
  if (!c) return null;
  return (
    <span className="flex shrink-0 items-center gap-1 text-[11px] font-bold motion-safe:animate-bounce">
      {c.up > 0 && <span className="text-tendril-deep">▲{c.up}</span>}
      {c.gain > 0 && <span className="rounded-full bg-mocha px-1.5 text-white">+{c.gain}</span>}
    </span>
  );
}

const SUSPENSE_MS = 1800;
const BADGE_MS = 2600;

/** 퀴즈 정답 공개 순간에는 바로 바꾸지 않고 「두근두근」 잠깐 뜸을 들인다 */
function useRankStage(live: RankRow[] | undefined, reveal: boolean) {
  const [held, setHeld] = useState<RankRow[] | undefined>(undefined);
  const [waiting, setWaiting] = useState(false);
  const lastReveal = useRef(reveal);
  const lastLive = useRef(live);
  useEffect(() => {
    const opened = reveal && !lastReveal.current;
    lastReveal.current = reveal;
    if (!opened) { lastLive.current = live; return; }
    setHeld(lastLive.current);
    setWaiting(true);
    const id = window.setTimeout(() => { setHeld(undefined); setWaiting(false); }, SUSPENSE_MS);
    return () => window.clearTimeout(id);
  }, [reveal, live]);
  return { shown: waiting ? held ?? live : live, waiting };
}

/** 바뀐 점수 · 순위를 배지로, 줄 자리 이동은 위아래로 미끄러지게(FLIP) */
function useRankMotion(rows: RankRow[] | undefined) {
  const [changes, setChanges] = useState<Map<string, RankChange>>(new Map());
  const prev = useRef<RankRow[] | null>(null);
  const tops = useRef(new Map<string, number>());
  const listRef = useRef<HTMLOListElement>(null);
  const sig = (rows ?? []).map((r) => `${r.name}:${r.rank}:${r.score}`).join("|");
  useLayoutEffect(() => {
    const list = listRef.current;
    if (list) {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const next = new Map<string, number>();
      for (const li of Array.from(list.children) as HTMLElement[]) {
        const name = li.dataset.rankName ?? "";
        const top = li.getBoundingClientRect().top;
        next.set(name, top);
        const old = tops.current.get(name);
        if (!reduce && old !== undefined && Math.abs(old - top) > 1) {
          li.animate([{ transform: `translateY(${old - top}px)` }, { transform: "translateY(0)" }], { duration: 650, easing: "cubic-bezier(.2,.8,.2,1)" });
        }
      }
      tops.current = next;
    }
    if (!rows) return;
    const before = prev.current;
    prev.current = rows;
    if (!before) return;
    const c = rankChanges(before, rows);
    if (c.size === 0) return;
    setChanges(c);
    const id = window.setTimeout(() => setChanges(new Map()), BADGE_MS);
    return () => window.clearTimeout(id);
    // sig 가 바뀔 때만(같은 랭킹이 다시 내려와도 움직이지 않게)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sig]);
  return { changes, listRef };
}
