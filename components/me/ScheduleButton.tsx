'use client';

import { useRef } from 'react';

/** 「내 수업」 카드의 「📅 일정」 (2026-12-30 사용자 「일정 버튼 넣어줘」). 창을 열면 이번 달부터 보인다. 머리글과 닫기는 스크롤해도 그대로 */
export default function ScheduleButton({ title, month, children }: { title: string; /** 처음 보일 달 YYYY-MM */ month: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), body = useRef<HTMLDivElement>(null);
  const open = () => {
    ref.current?.showModal();
    const box = body.current, months = [...(box?.querySelectorAll<HTMLElement>('[data-month]') ?? [])];
    const at = months.find((s) => s.dataset.month! >= month) ?? months.at(-1);
    if (box && at) box.scrollTop = at.offsetTop - box.offsetTop - 12;
  };
  return (
    <>
      <button type="button" onClick={open} className="rounded-full border border-line-strong bg-paper px-4 py-2 text-sm font-medium text-ink hover:border-mocha hover:text-mocha">📅 일정</button>
      <dialog ref={ref} aria-label={`${title} 일정`} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}
        className="m-auto max-h-[88dvh] w-[min(60rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-line-strong bg-paper p-0 text-ink backdrop:bg-black/45">
        <div className="flex max-h-[88dvh] flex-col">
          <div className="flex items-center gap-3 border-b border-line bg-gardenia px-5 py-3">
            <h2 className="min-w-0 flex-1 text-base font-bold [word-break:keep-all]">{title} 일정</h2>
            <button type="button" onClick={() => ref.current?.close()} aria-label="닫기" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xl hover:bg-line">×</button>
          </div>
          <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5">{children}</div>
        </div>
      </dialog>
    </>
  );
}
