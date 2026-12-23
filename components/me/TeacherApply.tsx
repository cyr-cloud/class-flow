"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TEACHER_MESSAGE_MAX, TEACHER_NAME_MAX, TEACHER_SUBJECT_MAX, type TeacherStatus } from "@/lib/auth/teacherRequest";

// 강사 신청 칸 (CLS-67). 한 곳에서만 쓴다 — 강사 화면(내 수업)에 들어왔는데 아직 강사가 아닐 때.
// 가입 첫 화면의 「강사로도 쓸래요」는 같은 API를 부른다.
export default function TeacherApply({ status }: { status: Exclude<TeacherStatus, "teacher"> }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (status === "pending") {
    return (
      <p className="mt-6 rounded-2xl bg-mocha-tint px-5 py-4 text-sm leading-relaxed text-mocha-deep">
        <b className="block text-[15px]">강사 신청을 받았어요 · 심사 중</b>
        관리자가 확인하면 이 화면에서 바로 수업을 만들 수 있어요. 그동안은 학생으로 수업에 참여할 수 있어요.
      </p>
    );
  }

  async function apply() {
    setBusy(true);
    setError("");
    try {
      const r = await fetch("/api/profile/teacher", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, subject, message }) });
      if (!r.ok) { setError(((await r.json().catch(() => null)) as { message?: string } | null)?.message ?? "신청하지 못했어요."); return; }
      router.refresh();
    } catch {
      setError("연결하지 못했어요. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="mt-6 grid gap-3" onSubmit={(e) => { e.preventDefault(); void apply(); }}>
      {status === "rejected" && <p className="rounded-xl bg-gardenia px-4 py-3 text-sm text-ink-soft">지난 신청은 실명과 강의 분야를 확인할 수 없어 보류됐어요. 아래에 실명과 강의 분야를 적어 다시 신청해 주세요.</p>}
      <label htmlFor="teacher-name" className="text-sm font-medium text-ink">실명 (필수)</label>
      <input id="teacher-name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={TEACHER_NAME_MAX} disabled={busy} autoComplete="name"
        placeholder="예: 홍길동"
        className="rounded-xl border border-line-strong bg-paper px-4 py-3 text-sm text-ink outline-none focus:border-mocha disabled:opacity-60" />
      <label htmlFor="teacher-subject" className="text-sm font-medium text-ink">강의 분야 (필수)</label>
      <input id="teacher-subject" value={subject} onChange={(e) => setSubject(e.target.value)} required minLength={2} maxLength={TEACHER_SUBJECT_MAX} disabled={busy}
        placeholder="예: 파이썬 기초, 데이터 분석"
        className="rounded-xl border border-line-strong bg-paper px-4 py-3 text-sm text-ink outline-none focus:border-mocha disabled:opacity-60" />
      <p className="text-xs leading-relaxed text-mute">실명과 강의 분야는 강사 승인 심사에만 쓰고 운영자만 봐요. 다른 회원에게는 닉네임만 보여요.</p>
      <label htmlFor="teacher-message" className="text-sm font-medium text-ink">소속 · 하고 싶은 말 (선택)</label>
      <textarea id="teacher-message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={TEACHER_MESSAGE_MAX} rows={3} disabled={busy}
        placeholder="예: OO교육원 파이썬 기초 강의"
        className="rounded-xl border border-line-strong bg-paper px-4 py-3 text-sm text-ink outline-none focus:border-mocha disabled:opacity-60" />
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-mocha-deep">{error}</p>
      <button disabled={busy} className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white hover:bg-mocha-deep disabled:opacity-50">
        {busy ? "신청 중…" : "강사 신청하기"}
      </button>
    </form>
  );
}
