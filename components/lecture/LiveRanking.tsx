"use client";
// 실시간 참여 랭킹 — 화면 오른쪽에 떠 있다 (2026-12-07 사용자 「참여도가 높은 학생들 랭킹을 오른쪽에 실시간으로」).
// 강사가 끄면(녹화 강의 등) 서버가 랭킹을 아예 내려주지 않아 강사·학생 모두 사라진다.
// 넓은 화면에선 펼쳐 두고, 좁은 화면에선 «🏆 랭킹» 버튼만 두었다가 눌러서 연다.
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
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

  const rows = state.ranking;
  // 마을 캐릭터 얼굴 그림 — 열쇠만 내려오므로 주소는 따로 받는다 (서명 주소라 상태에 담지 않는다)
  const lookKeys = [...new Set((rows ?? []).flatMap((r) => (r.look ? [r.look] : [])))].sort().join(",");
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

  if (!rows || open === null) return null;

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
      {rows.length === 0 ? (
        <p className="text-xs leading-relaxed text-mute">퀴즈·설문에 답하거나 실습 결과물을 올리면 여기에 이름이 올라와요.</p>
      ) : (
        <ol className="space-y-1.5">
          {rows.map((r) => (
            <li key={r.name} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors ${r.me ? "bg-mocha-tint font-semibold text-mocha" : "text-ink"}`}>
              <span className="w-6 text-center tabular-nums">{MEDALS[r.rank - 1] ?? r.rank}</span>
              {r.look && faces[r.look]
                // eslint-disable-next-line @next/next/no-img-element -- 서명 주소라 이미지 최적화를 거치지 않는다
                ? <img src={faces[r.look]} alt="" className="h-7 w-7 shrink-0 rounded-full border border-line bg-gardenia object-cover object-top" />
                : <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gardenia text-xs font-bold text-mocha">{r.name.slice(0, 1)}</span>}
              <span className="min-w-0 flex-1 truncate">{r.name}{r.me && <span className="ml-1 text-xs">(나)</span>}</span>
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
