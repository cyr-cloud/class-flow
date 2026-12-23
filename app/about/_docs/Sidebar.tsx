"use client";

// 문서 왼쪽 목차. 넓은 화면은 왼쪽에 붙어 있고, 좁은 화면은 위쪽 「목차」 버튼으로 펼친다.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { DOC_FLAT, DOC_NAV } from "./nav";

function Links({ pathname, onPick }: { pathname: string; onPick?: () => void }) {
  return (
    <div className="grid gap-6">
      {DOC_NAV.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-xs font-bold uppercase tracking-wider text-mute">{g.title}</p>
          <ul className="mt-2 grid gap-0.5">
            {g.items.map((d) => {
              const on = pathname === d.href;
              return (
                <li key={d.href}>
                  <Link href={d.href} onClick={onPick} aria-current={on ? "page" : undefined}
                    className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${on ? "bg-mocha-tint font-semibold text-mocha-deep" : "text-ink-soft hover:bg-cream hover:text-ink"}`}>
                    {d.title}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

export default function DocSidebar() {
  const pathname = usePathname() ?? "/about";
  const [open, setOpen] = useState(false);
  const current = DOC_FLAT.find((d) => d.href === pathname)?.title ?? "목차";

  return (
    <>
      {/* 좁은 화면: 위쪽 목차 버튼 */}
      <div className="lg:hidden">
        <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}
          className="flex w-full items-center justify-between rounded-xl border border-line bg-paper px-4 py-3 text-left text-sm font-semibold text-ink">
          <span><span className="mr-2 text-mute">목차</span>{current}</span>
          <span aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`}>⌄</span>
        </button>
        {open && <nav aria-label="가이드 목차" className="mt-2 rounded-xl border border-line bg-paper p-3"><Links pathname={pathname} onPick={() => setOpen(false)} /></nav>}
      </div>
      {/* 넓은 화면: 왼쪽에 붙은 목차 */}
      <nav aria-label="가이드 목차" className="sticky top-28 hidden max-h-[calc(100dvh-8rem)] overflow-y-auto pb-8 pr-2 lg:block">
        <Links pathname={pathname} />
      </nav>
    </>
  );
}
