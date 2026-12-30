"use client";

// 헤더 알림 (GAME-32). 가입 축하·쪽지·이벤트. 캐릭터를 쓸 수 있는 사람에게만 보인다.
// 수업 화면(강사·학생)에서는 화면을 가리지 않게 띄우지 않는다.

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { isExternal, stallNotice, type Notice } from "@/lib/notices/model";
import Letter, { NOTICES_CHANGED } from "./Letter";
import styles from "./Letter.module.css";

const IN_LESSON = /^\/(teacher|student)(\/|$)/;
const dateText = (iso: string) => new Date(iso).toLocaleDateString("ko-KR", { month: "long", day: "numeric", timeZone: "Asia/Seoul" });

/** village: 마을 안에서는 마을을 떠나지 않게 다른 곳은 새 탭으로 열고, 입점 소식은 마을이 직접 연다 */
export default function HeaderBell({ village }: { village?: (stall: string) => void }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const hidden = IN_LESSON.test(pathname);
  const [list, setList] = useState<Notice[] | null>(null);
  const [open, setOpen] = useState(false);
  const [letter, setLetter] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const load = useCallback(() => {
    fetch("/api/notices", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setList(d?.notices ?? null))
      .catch(() => setList(null));
  }, []);

  useEffect(() => {
    if (hidden) return;
    load();
    window.addEventListener(NOTICES_CHANGED, load);
    return () => window.removeEventListener(NOTICES_CHANGED, load);
  }, [pathname, hidden, load]);

  // 바깥을 누르거나 Esc를 누르면 닫는다
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  useEffect(() => { if (letter && !dialog.current?.open) dialog.current?.showModal(); }, [letter]);

  if (hidden || !list) return null;
  const unread = list.filter((n) => !n.read).length;

  function choose(n: Notice) {
    setOpen(false);
    if (n.letter) { setLetter(n.key); return; } // 쪽지는 열 때 서버가 읽음으로 바꾼다
    if (!n.read) {
      setList((old) => old?.map((x) => (x.key === n.key ? { ...x, read: true } : x)) ?? null);
      void fetch("/api/notices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: n.key }) }).catch(() => {});
    }
    const stall = stallNotice(n.key);
    if (village && stall && stall !== "new") village(stall);
    else if (n.href && isExternal(n.href)) window.open(n.href, "_blank", "noopener,noreferrer");
    else if (n.href && village) window.open(n.href, "_blank", "noopener");
    else if (n.href) router.push(n.href);
  }

  return (
    <div className="relative" ref={box}>
      <button
        type="button"
        aria-label={unread ? `알림, 안 읽은 알림 ${unread}개` : "알림"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[17px] transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mocha"
      >
        <span aria-hidden="true">🔔</span>
        {unread > 0 && (
          <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#d8483e] px-1 text-[11px] font-bold leading-none text-white">{unread}</span>
        )}
      </button>
      {open && (
        <section aria-label="알림 목록" className="absolute right-0 top-11 z-50 max-h-[70dvh] w-[340px] overflow-y-auto rounded-2xl border border-line-strong bg-paper py-2 text-ink shadow-lg max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-16 max-sm:w-auto">
          <h2 className="px-4 pb-1 pt-2 text-sm font-bold">알림</h2>
          {list.length === 0 && <p className="px-4 py-6 text-center text-sm text-mute">아직 알림이 없어요.</p>}
          <ul>
            {list.map((n) => (
              <li key={n.key}>
                <button type="button" onClick={() => choose(n)} className={`flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left hover:bg-cream ${n.read ? "" : "bg-mocha-tint"}`}>
                  {n.icon ? <span aria-hidden="true" className="text-[22px] leading-none">{n.icon}</span> : <span aria-hidden="true" className="mx-[7px] mt-1.5 block h-2 w-2 shrink-0 rounded-full bg-mocha" />}
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${n.read ? "font-medium text-ink-soft" : "font-bold"}`}>{n.title}</span>
                    <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-soft">{n.letter && n.read ? "받은 선물을 다시 볼 수 있어요." : n.body}</span>
                    <span className="mt-1 block text-xs text-mute">{dateText(n.date)}</span>
                  </span>
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#d8483e]"><span className="sr-only">안 읽음</span></span>}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {letter && (
        <dialog ref={dialog} className={styles.dialog} aria-label="쪽지" onClose={() => setLetter(null)}>
          <Letter
            kind={letter}
            onLater={() => dialog.current?.close()}
            onDone={() => { dialog.current?.close(); if (village) return; router.push("/me/characters?view=start"); router.refresh(); }}
          />
        </dialog>
      )}
    </div>
  );
}
