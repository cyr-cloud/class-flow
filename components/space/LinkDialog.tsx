"use client";

// 마을 대화에서 바깥 사이트 링크를 눌렀을 때: 바로 열지 않고 어디로 가는지 먼저 보여 준다(2026-12-02 사용자 요청: 안전 확인 필수).
// 새 탭으로 열고(noopener·noreferrer) 마을은 그대로 둔다.

import { useEffect, useRef } from "react";

export default function LinkDialog({ href, host, by, onClose }: { href: string; host: string; by: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const go = () => { window.open(href, "_blank", "noopener,noreferrer"); ref.current?.close(); };
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-labelledby="link-title"
      onPointerDown={(e) => e.stopPropagation()}
      className="m-auto w-[min(var(--space-dialog-w),calc(100vw-24px))] rounded-3xl border-0 bg-paper p-6 text-ink shadow-xl backdrop:bg-ink/50">
      <h2 id="link-title" className="text-lg font-bold">마을 밖 사이트로 가요</h2>
      <p className="mt-1 text-sm text-ink-soft"><b className="text-ink">{by}</b>님이 보낸 링크예요.</p>
      <div className="mt-4 rounded-2xl bg-cream px-4 py-3">
        <p className="text-xs text-mute">가는 곳</p>
        <p className="mt-0.5 break-all text-lg font-bold">{host}</p>
        <p className="mt-1 break-all text-xs text-ink-soft">{href}</p>
      </div>
      <p className="mt-3 text-xs leading-5 text-ink-soft">아는 사람이 보낸 링크만 열어 주세요. 열린 사이트에서 로그인, 비밀번호, 결제 정보를 묻는다면 바로 닫으세요.</p>
      <div className="mt-5 flex gap-2">
        <button type="button" onClick={go} className="flex-1 rounded-full bg-ink px-4 py-3 text-sm font-bold text-white hover:bg-mocha-deep">새 탭에서 열기</button>
        <button type="button" autoFocus onClick={() => ref.current?.close()} className="rounded-full bg-gardenia px-5 py-3 text-sm font-bold">취소</button>
      </div>
    </dialog>
  );
}
