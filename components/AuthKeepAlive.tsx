"use client";

// 로그인 표를 만료 전에 한 번만 미리 연장한다(/api/auth/keepalive, 2026-12-18 멈춤 원인 조사).
// 탭이 여러 개여도 한 탭만 부른다(navigator.locks + 마지막으로 부른 시각).

import { useEffect } from "react";

const EVERY_MS = 5 * 60 * 1000;
const KEY = "classflow:auth-keepalive";

function ping() {
  const run = async () => {
    const last = Number(localStorage.getItem(KEY) || 0);
    if (Date.now() - last < EVERY_MS - 30_000) return;
    localStorage.setItem(KEY, String(Date.now()));
    try { await fetch("/api/auth/keepalive", { method: "POST", cache: "no-store" }); } catch { /* 다음 차례에 다시 */ }
  };
  if (typeof navigator !== "undefined" && navigator.locks) void navigator.locks.request(KEY, { ifAvailable: true }, (lock) => (lock ? run() : undefined));
  else void run();
}

export default function AuthKeepAlive() {
  useEffect(() => {
    ping();
    const timer = window.setInterval(ping, EVERY_MS);
    const onVisible = () => { if (document.visibilityState === "visible") ping(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  return null;
}
