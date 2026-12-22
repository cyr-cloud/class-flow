'use client';
// 강사 수업 페이지의 「연필 눌러 고치기」 (CLS-101). 평소에는 보기만, 연필을 눌렀을 때만 고치는 폼이 나온다.
import { useState } from 'react';

function PencilIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z" />
      <path d="M11.5 5.5l3 3" />
    </svg>
  );
}

function PencilButton({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      aria-label={open ? `${label} 닫기` : label}
      title={open ? '닫기' : label}
      className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors ${open ? 'border-mocha bg-mocha text-white' : 'border-line-strong text-ink-soft hover:border-mocha hover:text-mocha'}`}
    >
      {open ? <span aria-hidden className="text-sm leading-none">✕</span> : <PencilIcon />}
    </button>
  );
}

/** 수업 이름 옆 연필 → 누르면 「수업 정보 고치기」 폼이 제목 아래에 펼쳐진다 */
export function CourseTitleEdit({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="mt-2 flex items-center gap-2">
        <h1 className="text-2xl font-bold text-ink">{title}</h1>
        <PencilButton open={open} label="수업 정보 고치기" onClick={() => setOpen((v) => !v)} />
      </div>
      {open && (
        <section aria-label="수업 정보 고치기" className="mt-4 rounded-2xl border border-line-strong bg-paper px-5 py-5">
          {children}
        </section>
      )}
    </>
  );
}

/** 탭 안의 글: 평소엔 보기(view), 연필을 누르면 고치는 폼(children) */
export function PencilPanel({ heading, hint, view, children, startOpen = false }: { heading: string; hint: string; view: React.ReactNode; children: React.ReactNode; startOpen?: boolean }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <div>
      <div className="flex items-start gap-3 border-b border-line px-5 py-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-ink">{heading}</h2>
          <p className="mt-0.5 text-xs text-mute">{hint}</p>
        </div>
        <PencilButton open={open} label={`${heading} 고치기`} onClick={() => setOpen((v) => !v)} />
      </div>
      <div className="px-5 py-4">{open ? children : view}</div>
    </div>
  );
}
