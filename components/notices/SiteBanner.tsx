"use client";

// 헤더 아래 띠 배너. 기간제 이벤트(lib/notices/model.ts EVENTS의 banner)를 로그인 없이 모두에게 보여 준다.
// 기간이 지나면 저절로 사라지고, 닫으면 그 배너는 이 기기에서 다시 뜨지 않는다.
// 수업 화면(강사·학생)에서는 화면을 가리지 않게 띄우지 않는다.

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { activeBanner, type Banner } from "@/lib/notices/model";

const IN_LESSON = /^\/(teacher|student)(\/|$)/;
const closedKey = (key: string) => `classflow:banner-closed:${key}`;

export default function SiteBanner() {
  const pathname = usePathname() ?? "/";
  const [banner, setBanner] = useState<Banner | null>(null);

  // 시간·닫음 표시는 브라우저에서만 읽는다(하이드레이션 안전)
  useEffect(() => {
    const b = activeBanner();
    let closed = false;
    try { closed = !!b && localStorage.getItem(closedKey(b.key)) === "1"; } catch { /* 저장소를 못 쓰면 그냥 보인다 */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 지금 시각은 브라우저에서만 안다
    setBanner(closed ? null : b);
  }, []);

  if (!banner || IN_LESSON.test(pathname)) return null;

  function close() {
    try { localStorage.setItem(closedKey(banner!.key), "1"); } catch { /* 무시 */ }
    setBanner(null);
  }

  return (
    <aside aria-label="이벤트 안내" className="border-b border-line bg-mocha-tint text-ink">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 text-sm sm:px-6">
        <p className="min-w-0 flex-1">
          <span className="font-medium">{banner.text}</span>{" "}
          <a
            href={banner.href}
            target="_blank"
            rel="noopener noreferrer"
            className="whitespace-nowrap font-bold text-mocha underline underline-offset-2 hover:opacity-80"
          >
            {banner.link}
          </a>
        </p>
        <button
          type="button"
          onClick={close}
          aria-label="배너 닫기"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-soft hover:bg-white/60 focus-visible:outline-2 focus-visible:outline-mocha"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    </aside>
  );
}
