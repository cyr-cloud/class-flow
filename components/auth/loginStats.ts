"use client";

// 로그인 지표(AUTH-07e). 로그인 단추를 누르면 방법만 이 탭에 적어 두고,
// 로그인을 마치고 처음 그려지는 화면(LoginDoneTracker)에서 login_done을 한 번 보낸다.
// 구글·네이버는 다른 사이트를 거쳐 서버가 돌려보내므로 로그인 화면에서는 끝났는지 알 수 없다.

import { track } from "@/lib/analytics";

export type LoginMethod = "google" | "naver" | "email";
const KEY = "cf-login-pending";
const TTL = 30 * 60 * 1000; // 30분 안에 돌아오지 않으면 버린다

export function loginClick(method: LoginMethod) {
  track("login_click", { method });
  try { sessionStorage.setItem(KEY, JSON.stringify({ method, at: Date.now() })); } catch { /* 지표는 덤이다 */ }
}

/** 적어 둔 로그인 방법을 꺼내고 지운다. 없거나 오래됐으면 null */
export function takePendingLogin(): LoginMethod | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    const v = JSON.parse(raw) as { method?: string; at?: number };
    if (typeof v.at !== "number" || Date.now() - v.at > TTL) return null;
    return v.method === "google" || v.method === "naver" || v.method === "email" ? v.method : null;
  } catch { return null; }
}

/** 로그인 화면에서 아직 로그인 전인지 다시 볼 때(돌아왔는데 실패한 경우) 적어 둔 것을 지운다 */
export function clearPendingLogin() {
  try { sessionStorage.removeItem(KEY); } catch { /* 무시 */ }
}
