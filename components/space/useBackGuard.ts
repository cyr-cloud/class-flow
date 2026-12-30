"use client";

import { useEffect, useRef } from "react";

/**
 * 게임을 하는 동안 뒤로 가기(마우스 옆 버튼, 화면을 옆으로 밀기, Alt+왼쪽)로 마을에서 나가지지 않게 한다
 * (2026-12-30 「뚝딱씨는 자꾸 나가지네」 「마을 나가지고 파이썬 훈련장이 뜹니다」: 훈련장에 다녀온 탭은 바로 앞 화면이 훈련장이다).
 * 지금 화면을 방문 기록에 하나 더 넣어 두고, 뒤로 가기가 오면 다시 넣는다. 주소와 Next가 쓰는 상태는 그대로 둔다.
 */
export function useBackGuard(on: boolean, blocked: () => void) {
  const say = useRef(blocked);
  useEffect(() => { say.current = blocked; });
  useEffect(() => {
    if (!on) return;
    const here = location.href, state = history.state as unknown;
    const hold = () => history.pushState(state, "", here);
    const back = () => { hold(); say.current(); };
    hold();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, [on]);
}
