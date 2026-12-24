import { useEffect } from "react";

/** 다른 탭을 보고 있을 때 온 부르기 · 팀 초대를 탭 제목으로 알린다. 돌아오거나 답하면 원래 제목으로 */
export function useTabAlert(text: string | null) {
  useEffect(() => {
    if (!text) return;
    const before = document.title;
    let on = false;
    const tick = () => { on = document.hidden && !on; document.title = on ? text : before; };
    tick();
    const t = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", tick); document.title = before; };
  }, [text]);
}
