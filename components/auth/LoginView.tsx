"use client";

// 로그인 화면을 연 것을 센다(AUTH-07e). 앞서 눌러 두고 돌아오지 못한 로그인 표시는 여기서 지운다.

import { useEffect } from "react";
import { track } from "@/lib/analytics";
import type { DeviceOs } from "@/lib/auth/inApp";
import { clearPendingLogin } from "./loginStats";

export default function LoginView({ inapp, os }: { inapp: boolean; os: DeviceOs }) {
  useEffect(() => {
    clearPendingLogin();
    track("login_view", { inapp, os });
  }, [inapp, os]);
  return null;
}
