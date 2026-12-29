"use client";

// 마을 강의 도서관 책장 (GAME-64). 도서관 문 앞에 서면 열린다(공간이동처럼).
// 전자책·녹화 강의는 유코스토어, 유튜브는 클래스플로우 강의에서 가져온다. 라이브 강의는 라이브 강의실에 있다.
// 우리 사이트(*.yuniq-coding.shop)는 새 탭으로 바로, 그 밖은 가는 곳을 먼저 보여 준다(LinkDialog).

import { useEffect, useRef, useState } from "react";
import type { Book, ShelfKind } from "@/lib/space/library";
import { isOurs } from "@/lib/space/links";

const TABS: { kind: ShelfKind; label: string; empty: string }[] = [
  { kind: "ebook", label: "📕 전자책", empty: "아직 올라온 전자책이 없어요." },
  { kind: "video", label: "🎬 녹화 강의", empty: "아직 올라온 녹화 강의가 없어요." },
  { kind: "youtube", label: "▶️ 유튜브", empty: "아직 올라온 유튜브 강의가 없어요." },
];

export default function LibraryDialog({ onClose, onOutside }: { onClose: () => void; onOutside: (href: string, host: string) => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [books, setBooks] = useState<Book[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<ShelfKind>("ebook");
  useEffect(() => {
    ref.current?.showModal();
    let alive = true;
    fetch("/api/space/library", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d) => { if (alive) setBooks(d.books ?? []); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);
  const open = (b: Book) => {
    if (!b.href) return;
    const u = new URL(b.href, location.origin);
    if (u.origin === location.origin) { window.open(u.href, "_blank", "noopener,noreferrer"); return; }
    if (isOurs(u.hostname, location.hostname) || u.hostname.endsWith(".yuniq-coding.shop")) { window.open(u.href, "_blank", "noopener,noreferrer"); return; }
    onOutside(u.href, u.hostname);
  };
  const shown = books?.filter((b) => b.kind === tab) ?? [];
  const cur = TABS.find((t) => t.kind === tab)!;
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} onPointerDown={(e) => e.stopPropagation()} aria-labelledby="library-title"
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] max-h-[88dvh] overflow-auto rounded-3xl border-0 bg-paper p-0 text-ink shadow-xl backdrop:bg-ink/50">
      <div className="sticky top-0 z-10 flex items-start justify-between gap-3 bg-[#f3e6d3] px-6 pb-4 pt-6">
        <div>
          <p className="text-xs font-bold text-mocha-deep">강의 도서관</p>
          <h2 id="library-title" className="mt-1 text-2xl font-bold">📚 책장</h2>
          <p className="mt-1 text-sm text-ink-soft">전자책, 녹화 강의, 유튜브 강의를 골라 보세요. 라이브 강의는 라이브 강의실에 있어요.</p>
        </div>
        <button type="button" aria-label="닫기" onClick={() => ref.current?.close()} className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xl hover:bg-paper/70">✕</button>
      </div>
      <div role="tablist" aria-label="책장 칸" className="flex gap-1 border-b border-line px-4 pt-3">
        {TABS.map((t) => (
          <button key={t.kind} type="button" role="tab" aria-selected={tab === t.kind} onClick={() => setTab(t.kind)}
            className={`rounded-t-xl px-4 py-2 text-sm font-bold ${tab === t.kind ? "bg-mocha-tint text-ink" : "text-mute hover:text-ink"}`}>
            {t.label}{books ? ` ${books.filter((b) => b.kind === t.kind).length}` : ""}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="p-5">
        {failed && <p role="alert" className="text-sm text-ink-soft">책장을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>}
        {!failed && !books && <p className="text-sm text-mute">책장을 여는 중이에요…</p>}
        {books && shown.length === 0 && <p className="rounded-2xl bg-cream px-5 py-10 text-center text-sm text-ink-soft">📭 {cur.empty}<br />올라오면 여기에 바로 보여요.</p>}
        {shown.length > 0 && (
          <ul className="grid gap-3 sm:grid-cols-2">
            {shown.map((b, i) => (
              <li key={i}>
                <button type="button" disabled={!b.href} onClick={() => open(b)} className="flex h-full w-full gap-3 rounded-2xl border border-line bg-paper p-3 text-left hover:border-mocha disabled:opacity-60">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {b.cover ? <img src={b.cover} alt="" className="h-20 w-16 shrink-0 rounded-lg object-cover" /> : <span aria-hidden="true" className="grid h-20 w-16 shrink-0 place-items-center rounded-lg bg-gardenia text-2xl">{b.kind === "ebook" ? "📕" : b.kind === "video" ? "🎬" : "▶️"}</span>}
                  <span className="min-w-0">
                    <b className="line-clamp-2 text-[15px]">{b.title}</b>
                    {b.text && <span className="mt-0.5 line-clamp-2 block text-xs text-ink-soft">{b.text}</span>}
                    <span className="mt-1 block text-xs font-semibold text-mocha-deep">{b.href ? `${b.price}, 보러 가기 →` : "곧 열려요"}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
