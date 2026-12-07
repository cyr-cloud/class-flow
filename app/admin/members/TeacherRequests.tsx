"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export interface TeacherRequestRow { user_id: string; nickname: string | null; email: string | null; message: string; requested_at: string }

const when = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" });

// 관리자: 강사 신청 승인·거절 (CLS-67). 승인하면 그 계정에 강사 역할이 붙는다.
export default function TeacherRequests({ rows }: { rows: TeacherRequestRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  async function decide(userId: string, approve: boolean) {
    setBusy(userId);
    setError("");
    try {
      const r = await fetch("/api/admin/teacher-requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, approve }) });
      if (!r.ok) setError(((await r.json().catch(() => null)) as { message?: string } | null)?.message ?? "처리하지 못했어요.");
      router.refresh();
    } catch {
      setError("연결하지 못했어요.");
    } finally {
      setBusy("");
    }
  }

  return (
    <section aria-labelledby="teacher-requests" className="mt-6 overflow-hidden rounded-2xl border border-mocha bg-paper">
      <h2 id="teacher-requests" className="border-b border-line bg-mocha-tint px-5 py-3 text-sm font-bold text-mocha-deep">강사 신청 {rows.length}건</h2>
      {error && <p role="alert" className="px-5 pt-3 text-sm text-mocha-deep">{error}</p>}
      <ul className="divide-y divide-line">
        {rows.map((r) => (
          <li key={r.user_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-bold text-ink">{r.nickname ?? "닉네임 없음"} <span className="text-xs font-normal text-mute">{r.email ?? ""} · {when.format(new Date(r.requested_at))}</span></p>
              {r.message && <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-ink-soft">{r.message}</p>}
            </div>
            <button type="button" disabled={!!busy} onClick={() => void decide(r.user_id, true)} className="rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-white hover:bg-mocha-deep disabled:opacity-50">승인</button>
            <button type="button" disabled={!!busy} onClick={() => void decide(r.user_id, false)} className="rounded-full border border-line-strong px-4 py-1.5 text-sm text-ink-soft hover:border-mocha disabled:opacity-50">거절</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
