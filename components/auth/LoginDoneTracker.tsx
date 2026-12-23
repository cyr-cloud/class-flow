"use client";

// 로그인을 마치고 처음 그려진 화면에서 login_done을 한 번 보낸다(AUTH-07e).
// 로그인 단추를 누른 탭에만 표시가 남아 있으므로, 평소에는 아무것도 묻지 않는다(주기 호출 없음).

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@/lib/analytics";
import { accountStatus } from "@/lib/auth/statusStore";
import { takePendingLogin } from "./loginStats";

async function signedIn(): Promise<boolean> {
  const known = await accountStatus.wait(4000); // 상단 바가 이미 물어본 답이 있으면 그것을 쓴다
  if (known) return known.signedIn;
  try {
    const r = await fetch("/api/auth/status", { cache: "no-store" });
    return r.ok && !!(await r.json()).signedIn;
  } catch { return false; }
}

export default function LoginDoneTracker() {
  const path = usePathname();
  useEffect(() => {
    if (path === "/login") return; // 로그인 화면은 LoginView가 맡는다
    const method = takePendingLogin();
    if (!method) return;
    // 화면이 바로 넘어가도(닉네임 → 마을) 한 번은 보낸다. 표시는 이미 꺼냈으므로 두 번 가지 않는다
    void signedIn().then((ok) => { if (ok) track("login_done", { method }); });
  }, [path]);
  return null;
}
