"use client";
// 홈 화면 앱으로 열렸는지, 브라우저가 바로 추가할 수 있다고 알려 왔는지(APP-01)
import { useSyncExternalStore } from "react";

interface PromptEvent extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> }
const CLOSED = "classflow:app-card-closed", listeners = new Set<() => void>();
let ask: PromptEvent | null = null, closed: boolean | null = null;
const tell = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e as PromptEvent; tell(); });
  window.addEventListener("appinstalled", () => { ask = null; closeCard(); });
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

const MODE = "(display-mode: standalone)";
const inApp = () => window.matchMedia(MODE).matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
const watchMode = (l: () => void) => { const m = window.matchMedia(MODE); m.addEventListener("change", l); return () => m.removeEventListener("change", l); };
/** 홈 화면에 추가한 앱으로 열렸나. 서버에서는 늘 아니라고 본다 */
export const useStandalone = () => useSyncExternalStore(watchMode, inApp, () => false);

export const useCanAsk = () => useSyncExternalStore(subscribe, () => !!ask, () => false);
/** 브라우저의 추가 창을 띄운다. 한 번 쓴 창은 다시 못 쓴다 */
export async function askInstall(): Promise<boolean> { const e = ask; if (!e) return false; ask = null; await e.prompt(); const r = await e.userChoice; tell(); return r.outcome === "accepted"; }

const readClosed = () => { if (closed === null) try { closed = localStorage.getItem(CLOSED) === "1"; } catch { closed = false; } return closed; };
/** 안내 카드를 닫았나. 서버에서는 닫힌 것으로 두어 깜빡이지 않게 한다 */
export const useCardClosed = () => useSyncExternalStore(subscribe, readClosed, () => true);
export function closeCard() { closed = true; try { localStorage.setItem(CLOSED, "1"); } catch { /* 이번만 닫힌다 */ } tell(); }
