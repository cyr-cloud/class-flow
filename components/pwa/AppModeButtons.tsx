"use client";
// 홈 화면 앱에는 주소창이 없어 뒤로 가기 · 새로고침이 없다. 그때만 머리말에 두 단추를 보여 준다(APP-01)
import { usePathname, useRouter } from "next/navigation";
import { useStandalone } from "@/lib/pwa/store";

const BUTTON = "flex h-10 w-9 shrink-0 items-center justify-center rounded-full text-xl text-white/80 hover:bg-white/10 hover:text-white";
export default function AppModeButtons() {
  const app = useStandalone(), path = usePathname(), router = useRouter();
  if (!app) return null;
  return <>
    {path !== "/" && <button type="button" aria-label="뒤로" onClick={() => (window.history.length > 1 ? router.back() : router.push("/"))} className={`-ml-2 ${BUTTON}`}>‹</button>}
    <button type="button" aria-label="새로고침" onClick={() => window.location.reload()} className={BUTTON}>↻</button>
  </>;
}
