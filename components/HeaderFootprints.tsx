"use client";

// 상단 바의 발자국·레벨 (2026-12-02 회원 의견). 누르면 발자국 내역으로 간다.
// 화면을 옮길 때, 창으로 돌아올 때, 마을에서 발자국이 바뀌었을 때 다시 읽는다.

import Link from "next/link";
import { useEffect, useState } from "react";
import { FOOTPRINTS_CHANGED } from "@/lib/footprints/changed";
import { levelOf, type Footprints } from "@/lib/footprints/level";

export default function HeaderFootprints({ pathname, newTab }: { pathname: string; newTab: object }) {
  const [mine, setMine] = useState<Footprints | null>(null);
  useEffect(() => {
    let alive = true, busy = false;
    const load = () => {
      if (busy) return;
      busy = true;
      fetch("/api/space/footprints", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}", cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (alive && d?.footprints) setMine(d.footprints); })
        .catch(() => { /* 다음에 다시 */ })
        .finally(() => { busy = false; });
    };
    const back = () => { if (document.visibilityState === "visible") load(); };
    load();
    window.addEventListener(FOOTPRINTS_CHANGED, load);
    document.addEventListener("visibilitychange", back);
    return () => { alive = false; window.removeEventListener(FOOTPRINTS_CHANGED, load); document.removeEventListener("visibilitychange", back); };
  }, [pathname]);
  if (!mine) return null;
  const { level } = levelOf(mine.earned);
  return (
    <Link href="/me/footprints" {...newTab} aria-label={`레벨 ${level}, 발자국 ${mine.balance.toLocaleString()}개 · 발자국 내역 보기`} title="발자국 내역 보기"
      className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2.5 text-[13px] font-semibold text-white/90 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha">
      <span className="rounded-full bg-mocha px-2 py-0.5 text-[11.5px] font-bold text-white">Lv.{level}</span>
      <span aria-hidden="true" className="grid h-5 w-5 place-items-center rounded-full bg-white text-[11px]">🐾</span>
      <span className="tabular-nums">{mine.balance.toLocaleString()}</span>
    </Link>
  );
}
