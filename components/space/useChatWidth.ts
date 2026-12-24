import { useEffect, type RefObject } from "react";

/** 대화창 너비를 아래 입력칸 오른쪽 끝까지 맞춘다(2026-12-24 사용자 「채팅창 너비를 밑에 치는 곳만큼까지는 늘려주는게 자연스러울듯」).
 * 관리자 버튼 · 받는 사람 고르기로 입력칸 자리가 바뀌어도 따라간다. 휴대폰은 CSS가 화면 폭으로 덮는다 */
export function useChatWidth(dock: RefObject<HTMLElement | null>, form: RefObject<HTMLElement | null>, key: unknown) {
  useEffect(() => {
    const d = dock.current, f = form.current;
    if (!d || !f) return;
    const fit = () => d.style.setProperty("--chat-w", `${Math.ceil(f.getBoundingClientRect().right - d.getBoundingClientRect().left + 8)}px`);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(d); ro.observe(f);
    for (const c of f.parentElement?.children ?? []) ro.observe(c);
    return () => ro.disconnect();
  }, [dock, form, key]);
}
