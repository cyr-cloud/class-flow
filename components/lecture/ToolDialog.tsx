"use client";

// 강사 화면 아래에 접혀 있던 도구(퀴즈·실습 추가 · 학생 초대 · 강사용 링크)를 띄우는 창 (CLS-56).
// 2026-12-07 사용자 「이 밑에 있는것들도 참여 랭킹처럼 별도 모달로 띄워주는게 깔끔할거같기도」
// 머리글 단추로 열고, 바깥을 누르거나 Esc·× 로 닫는다.

import { useEffect, useId, useRef, type ReactNode } from "react";

export default function ToolDialog({
  open,
  title,
  onClose,
  wide = false,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const box = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    box.current?.focus();
    return () => previousFocus?.focus();
  }, [open]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/50 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`}
        className={`flex max-h-[90dvh] w-full ${wide ? "max-w-4xl" : "max-w-2xl"} flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-2xl outline-none`}
        // 창 안에서 누른 화살표·Esc가 슬라이드 넘김으로 새지 않게 한다
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === "Escape") { event.preventDefault(); onClose(); }
        }}>
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-6 py-4">
          <h2 id={`${id}-title`} className="text-lg font-bold text-ink">{title}</h2>
          <button type="button" aria-label={`${title} 닫기`} onClick={onClose}
            className="h-10 w-10 shrink-0 rounded-full border border-line text-2xl leading-none text-ink-soft hover:bg-gardenia">×</button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      </section>
    </div>
  );
}
