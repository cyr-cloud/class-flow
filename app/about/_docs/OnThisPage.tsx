"use client";
// 오른쪽 「이 페이지 목차」. 본문 h2를 읽어 목록을 만들고, 지금 읽는 소제목을 강조한다(넓은 화면에서만 보임).
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type Item = { id: string; text: string };

export default function OnThisPage() {
  const pathname = usePathname();
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    // 닫혀 있는 창 안의 제목(1분 소개 영상 창 등)은 갈 곳이 없어 눌러도 움직이지 않는다 → 목차에서 뺀다
    // (2026-12-23 사용자 「왜 안눌려지냐 맨 위 목차가」)
    const heads = Array.from(document.querySelectorAll<HTMLHeadingElement>("article .doc-body h2")).filter((h) => !h.closest("dialog") && h.getClientRects().length > 0);
    const list = heads.map((h, i) => {
      const host = h.closest("section[id]");
      if (!h.id && !host) h.id = `sec-${i}`;
      if (!h.id && host) h.id = `${host.id}-h`;
      h.classList.add("scroll-mt-28");
      return { id: h.id, text: h.textContent?.trim() ?? "" };
    });
    const t = window.setTimeout(() => { setItems(list); setActive(list[0]?.id ?? ""); }, 0);
    const obs = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" },
    );
    heads.forEach((h) => obs.observe(h));
    return () => { window.clearTimeout(t); obs.disconnect(); };
  }, [pathname]);

  if (items.length < 2) return null;
  return (
    <nav aria-label="이 페이지 목차" className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto pb-8">
      <p className="text-xs font-semibold text-mute">이 페이지에서</p>
      <ul className="mt-3 grid gap-1 border-l border-line">
        {items.map((it) => (
          <li key={it.id}>
            <a
              href={`#${it.id}`}
              className={`-ml-px block border-l-2 py-1 pl-3 text-[13px] leading-snug ${active === it.id ? "border-mocha font-semibold text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
            >
              {it.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
