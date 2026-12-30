"use client";
// 실습 가이드 장 목차 카드(CLS-74) — 학생 화면 오른쪽 열, 참여 랭킹 아래에 같은 모양으로 붙는다.
// 2026-12-10 사용자 「목차가 저 참여랭킹 밑에 다른 모달이랑 같은 방식으로 붙으면 안돼?」 「하얀 부분에 넣지말고」
// 목차·지금 보는 자리·인원 배지는 교안(iframe)이 보내고(lib/lecture/guideToc.ts), 누르면 교안이 그 자리로 페이지를 내린다.
// 넓은 화면(1400px~)은 펼쳐 두고, 좁은 화면은 «📑 목차» 버튼으로 연다 — 참여 랭킹과 같다.
import { useEffect, useState, useSyncExternalStore } from "react";
import { guideToc } from "@/lib/lecture/guideToc";

const WIDE = "(min-width: 1400px)";
const watchWide = (l: () => void) => { const m = window.matchMedia(WIDE); m.addEventListener("change", l); return () => m.removeEventListener("change", l); };
const isWide = () => window.matchMedia(WIDE).matches;
const noWide = () => null;

/** inline: 발표(전체) 화면 오른쪽 칸에 그대로 끼운다. 접히지 않고 늘 펼쳐 둔다(CLS-129 「전체화면일때 참여현황 나와야할듯」) */
export default function GuideTocCard({ inline = false }: { inline?: boolean }) {
  const toc = useSyncExternalStore(guideToc.subscribe, guideToc.snapshot, guideToc.serverSnapshot);
  const wide = useSyncExternalStore(watchWide, isWide, noWide);
  const [choice, setOpen] = useState<boolean | null>(null);
  const open = inline || (choice ?? wide);
  // 이 카드가 있는 동안 교안 안 목차 카드는 숨는다
  useEffect(() => guideToc.host(), []);

  if (!toc || open === null) return null;

  if (!open) return (
    <button type="button" onClick={() => setOpen(true)} aria-expanded={false}
      className="pointer-events-auto rounded-full border border-line-strong bg-paper px-3 py-2 text-sm font-semibold text-ink shadow-sm hover:border-mocha">
      📑 목차
    </button>
  );

  const pick = (go: string) => {
    guideToc.go(go);
    // 좁은 화면에서 띄운 카드는 고르면 닫는다
    if (!wide && !inline) setOpen(false);
  };

  return (
    <nav aria-label="실습 가이드 목차" className="pointer-events-auto flex min-h-0 w-full flex-col rounded-2xl border border-line-strong bg-paper p-4 text-ink shadow-md">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-bold text-ink">{inline ? "📑 단계별 참여 현황" : "📑 목차"}</p>
        {!inline && <button type="button" onClick={() => setOpen(false)} aria-label="목차 접기" className="rounded-full px-2 text-mute hover:bg-gardenia hover:text-ink">–</button>}
      </div>
      <ol className="-mx-1 min-h-0 space-y-0.5 overflow-y-auto px-1">
        {toc.items.map((it) => {
          const on = it.go === toc.on;
          return (
            <li key={it.go}>
              <button type="button" onClick={() => pick(it.go)} aria-current={on ? "location" : undefined} title={it.t}
                className={`flex w-full items-center gap-1.5 rounded-lg py-1.5 text-left transition-colors ${it.lv === 2 ? "pl-5 pr-2 text-xs" : "px-2 text-sm"} ${on ? "bg-mocha-tint font-semibold text-mocha" : it.lv === 1 ? "font-semibold text-ink hover:bg-gardenia" : "text-ink-soft hover:bg-gardenia"}`}>
                <span className="min-w-0 flex-1 truncate">{it.t}</span>
                {/* 배지: ⭕끝낸 수 ❌막힌 수 — 아이콘과 개수만(CLS-74 「아이콘+ 개수」). 둘은 0명이어도 늘 같이 보인다(CLS-129 「통일성이 없어」) */}
                {it.n && <span className="shrink-0 rounded-full bg-tendril/15 px-1.5 text-[11px] font-bold tabular-nums text-ink-soft">{it.n}</span>}
                {(it.h || it.n) && <span className="shrink-0 rounded-full bg-rosetan/20 px-1.5 text-[11px] font-bold tabular-nums text-mocha-deep">{it.h ?? "❌0"}</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
