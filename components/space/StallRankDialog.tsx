"use client";

// 야시장 판매 랭킹(GAME-356, 2026-12-31 사용자 「지금까지 누적 가장 많이 판 브랜드/옷/탈것와 이번달 가장 많이 팔린 브랜드/옷/탈것」). 학생 천막에서 팔린 것만 센다
import { useEffect, useRef, useState } from "react";
import { STALL_KIND, type StallRank, type StallRankRow } from "@/lib/space/stallModel";
import { askStall } from "./stallClient";
import { BrandLogo } from "./StallDialog";

const WHAT = [["brand", "🏷️ 브랜드"], ["costume", `👕 ${STALL_KIND.costume}`], ["ride", `🛵 ${STALL_KIND.ride}`], ["deco", `🎀 ${STALL_KIND.deco}`]] as const;
const MEDAL = ["🥇", "🥈", "🥉"];

export default function StallRankDialog({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null), [rank, setRank] = useState<StallRank | null>(null), [bad, setBad] = useState(""), [span, setSpan] = useState<StallRankRow["span"]>("month");
  useEffect(() => { ref.current?.showModal(); askStall<{ rank: StallRank }>({ do: "rank" }).then((d) => setRank(d.rank)).catch((e: Error) => setBad(e.message)); }, []);
  const month = rank ? `${Number(rank.month.slice(5))}월` : "이번 달";
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="rank-title"
      className="m-auto max-h-[88dvh] w-[min(720px,calc(100vw-24px))] overflow-auto [scrollbar-color:#7d74a6_#1b1836] rounded-3xl border-0 bg-[#1b1836] p-0 text-white shadow-xl [word-break:keep-all] backdrop:bg-ink/60">
      <div className="sticky top-0 z-10 bg-[#1b1836] px-6 pb-3 pt-6">
        <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-bold text-[#7df0dc]">골목 야시장</p><h2 id="rank-title" className="mt-1 text-2xl font-bold">🏆 판매 랭킹</h2></div>
          <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-white/15">✕</button></div>
        <div role="tablist" aria-label="기간" className="mt-3 grid grid-cols-2 gap-2">{([["month", `${month} 순위`], ["all", "지금까지 순위"]] as const).map(([k, t]) => <button key={k} type="button" role="tab" aria-selected={span === k} onClick={() => setSpan(k)} className={`rounded-full py-2.5 text-sm font-bold ${span === k ? "bg-[#ffcf5a] text-[#3b1a10]" : "bg-white/10 text-white hover:bg-white/20"}`}>{t}</button>)}</div>
      </div>
      <div className="px-6 pb-6" aria-live="polite">
        {!rank ? <p role={bad ? "alert" : undefined} className="rounded-2xl bg-white/10 px-4 py-8 text-center text-sm">{bad || "랭킹을 세는 중…"}</p>
          : <div className="grid gap-3 sm:grid-cols-2">{WHAT.map(([what, label]) => { const rows = rank.rows.filter((r) => r.span === span && r.what === what); return (
            <section key={what} aria-label={label} className="min-w-0 rounded-2xl bg-white p-4 text-ink"><h3 className="font-bold">{label}</h3>
              {!rows.length ? <p className="mt-2 rounded-xl bg-cream px-3 py-5 text-center text-sm text-ink-soft">아직 팔린 것이 없어요.</p>
                : <ol className="mt-2 grid gap-2">{rows.map((r) => <li key={`${r.title}-${r.item}-${r.n}`} className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 ${r.place === 1 ? "bg-[#fff3cf]" : "bg-cream"}`}>
                  <span aria-label={`${r.place}위`} className="text-xl">{MEDAL[r.place - 1] ?? r.place}</span>
                  {what === "brand" ? <BrandLogo src={r.image} size={44} />
                    // eslint-disable-next-line @next/next/no-img-element
                    : r.image ? <img src={r.image} alt="" className="h-14 w-12 shrink-0 object-contain" /> : null}
                  <span className="min-w-0 flex-1"><b className="block leading-tight [overflow-wrap:anywhere]">{r.title}</b>{what !== "brand" && <small className="block truncate text-ink-soft">{r.brand}</small>}</span>
                  <b className="shrink-0 text-sm">{r.sold}개</b></li>)}</ol>}
            </section>); })}</div>}
        <p className="mt-3 text-sm leading-relaxed text-white/75">학생이 연 천막에서 예약받은 수로 세요. 취소해서 돌려준 것은 빼요. {month} 순위는 다음 달 1일에 새로 시작해요.</p>
      </div>
    </dialog>
  );
}
