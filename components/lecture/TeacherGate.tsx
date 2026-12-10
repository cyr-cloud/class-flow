"use client";

// 강사 화면 관문(CLS-76b). 2026-12-10 사용자 「애초에 권한이 없는데 강사모드로 저 화면에서 넘어가는게 의미가 없지,
// 강사모드로 넘어가는 순간 권한 확인해서 없으면 못넘어가게 하던가 해야지」.
// 이미 열린 수업이면 강사 화면을 그리기 전에 이 브라우저의 강사 열쇠를 확인한다.
//  - 맞는 열쇠가 있거나 강사용 링크(#key=)로 들어왔으면 그대로 연다
//  - 없고 로그인 계정이 관리자·과정 주인 강사면(canClaim) 진행권을 받아 저장한 뒤 연다
//  - 둘 다 아니면 강사 화면 대신 안내만 보여 준다(학생 화면으로 가기)

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

type Gate = "checking" | "open" | "blocked";
const storageKey = (sessionId: string) => `classflow:teacher:${sessionId}`;

async function holdsKey(sessionId: string, token: string): Promise<boolean> {
  const res = await fetch(`/api/live/${encodeURIComponent(sessionId)}`, { headers: { "x-teacher-token": token }, cache: "no-store" });
  if (!res.ok) return false;
  const body = await res.json().catch(() => null);
  return !!body && body.roster !== undefined; // 명단은 강사에게만 내려온다
}

export default function TeacherGate({ sessionId, canClaim, children }: { sessionId: string; canClaim: boolean; children: ReactNode }) {
  const [gate, setGate] = useState<Gate>("checking");
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        // 강사용 링크로 들어온 경우는 강사 화면(TeacherLink)이 열쇠를 확인·저장한다
        if (/^#key=[a-f0-9]{20,100}$/.test(window.location.hash)) { if (!cancelled) setGate("open"); return; }
        const saved = window.localStorage.getItem(storageKey(sessionId)) ?? "";
        if (saved && await holdsKey(sessionId, saved)) { if (!cancelled) setGate("open"); return; }
        if (!canClaim) { if (!cancelled) setGate("blocked"); return; }
        const res = await fetch(`/api/live/${encodeURIComponent(sessionId)}/claim`, { method: "POST", cache: "no-store" });
        const body = await res.json().catch(() => ({}));
        if (!res.ok || typeof body.token !== "string") throw new Error(body.error ?? "진행권을 가져오지 못했어요.");
        window.localStorage.setItem(storageKey(sessionId), body.token);
        if (!cancelled) setGate("open");
      } catch (e) {
        if (!cancelled) { setError(e instanceof Error ? e.message : "강사 권한을 확인하지 못했어요."); setGate("blocked"); }
      }
    })();
    return () => { cancelled = true; };
  }, [sessionId, canClaim]);

  if (gate === "open") return <>{children}</>;
  if (gate === "checking") return <p role="status" className="px-6 py-24 text-center text-sm text-mute">강사 권한을 확인하는 중이에요…</p>;
  return (
    <div className="mx-auto max-w-lg px-6 py-20">
      <p className="eyebrow">TEACHER</p>
      <h1 className="mt-3 text-2xl font-bold text-ink">이 수업의 강사 권한이 없어요</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        이 수업은 다른 강사 화면에서 진행 중이에요. 수업을 연 창이나 그 창에서 복사한 <b className="text-ink">강사용 링크</b>로 열어 주세요.
        관리자나 이 과정의 강사라면 로그인한 뒤 다시 들어오면 바로 이어서 진행할 수 있어요.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-rosetan">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href={`/student/${encodeURIComponent(sessionId)}`} className="rounded-full bg-ink px-5 py-3 text-sm font-medium text-white hover:bg-mocha-deep">학생 화면으로</Link>
        <Link href={`/login?next=${encodeURIComponent(`/teacher/${sessionId}`)}`} className="rounded-full border border-line-strong px-5 py-3 text-sm text-ink-soft hover:border-mocha hover:text-mocha">다른 계정으로 로그인</Link>
      </div>
    </div>
  );
}
