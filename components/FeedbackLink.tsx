"use client";
// 사이트 어디서나 쓰는 「의견 · 버그 신고」(HOME-20, 2026-12-23 사용자 「클래스플로우 자체에는 개선사항 버그신고가 없지?」 · 「만들어」).
// 마을 우편함(GAME-62)의 창 · 저장 · 관리자 화면(/admin/feedback)을 그대로 쓴다. 지금 보던 화면 주소가 함께 간다.
// 마을 안에서는 우편함이 있어 띄우지 않는다. 창은 누를 때만 받아 온다.
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState } from "react";

const MailDialog = dynamic(() => import("./space/MailDialog"), { ssr: false });

export default function FeedbackLink() {
  const pathname = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  if (pathname.startsWith("/space")) return null;
  return (
    <>
      <span className="mx-2">·</span>
      <button type="button" className="font-semibold text-mocha-deep underline-offset-2 hover:underline" onClick={() => setOpen(true)}>📮 의견 · 버그 신고</button>
      {open && <MailDialog title="의견 · 버그 신고" page={pathname} onClose={() => setOpen(false)} />}
    </>
  );
}
