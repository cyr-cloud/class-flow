"use client";

// 강사 인증자(강사·관리자 역할)가 마지막으로 고른 강사|학생 모드. 처음에는 강사.
import { useSyncExternalStore } from "react";
import type { NavRole } from "./tabs";

const KEY = "classflow:navRole";
const EVENT = "classflow:nav-role";

function read(): NavRole {
  try { return window.localStorage.getItem(KEY) === "student" ? "student" : "teacher"; } catch { return "teacher"; }
}
function subscribe(f: () => void) {
  window.addEventListener(EVENT, f);
  window.addEventListener("storage", f);
  return () => { window.removeEventListener(EVENT, f); window.removeEventListener("storage", f); };
}
export function useChosenRole(): NavRole {
  return useSyncExternalStore(subscribe, read, () => "teacher");
}
export function chooseRole(r: NavRole) {
  try { window.localStorage.setItem(KEY, r); } catch { /* 무시 */ }
  window.dispatchEvent(new Event(EVENT));
}
