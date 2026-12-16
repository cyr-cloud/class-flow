"use client";

// 배움 오솔길 정답 축하(PRAC-27, 2026-12-16 사용자 「왜 정답 맞출 때 고양이는 파이썬 기초에서만 나와?」).
// 훈련장의 치즈 기사 연출(components/space/TrainCheer, GAME-117)을 그대로 쓰되, app/practice/layout.tsx에 한 번만 붙여
// 문제 화면 어디서든 usePracticeCheer()로 부른다 — 새 문제 유형도 맞힐 때 부르기만 하면 같은 연출이 나온다.
// 그림 주소는 마을 회원에게만 서명해 보낸다(전과 같다). 그림이 없으면 「정답!」 글자 카드만 뜬다. 동작 줄이기 설정은 TrainCheer가 지킨다.
// 그림 주소는 약속으로 받아 화면을 막지 않는다(서명 목록을 처음 만들 때 느릴 수 있다, PRAC-26 속도 작업).

import { createContext, Suspense, use, useCallback, useContext, useState, type ReactNode } from "react";
import TrainCheer from "@/components/space/TrainCheer";

const Cheer = createContext<(text?: string) => void>(() => {});

/** 맞혔을 때 부른다. 파이썬 기초와 같은 규칙: 맞힐 때마다(발자국이 없어도) 나온다 */
export const usePracticeCheer = () => useContext(Cheer);

function Knight({ url, ...rest }: { url: Promise<string | undefined>; show: number; text: string; onDone: () => void }) {
  return <TrainCheer knightUrl={use(url)} {...rest} />;
}

export default function PracticeCheerProvider({ knightUrl, children }: { knightUrl: Promise<string | undefined>; children: ReactNode }) {
  const [show, setShow] = useState({ n: 0, text: "정답!" });
  const cheer = useCallback((text = "정답!") => setShow((s) => ({ n: s.n + 1, text })), []);
  const end = useCallback(() => setShow((s) => ({ ...s, n: 0 })), []);
  return (
    <Cheer.Provider value={cheer}>
      {children}
      <Suspense fallback={<TrainCheer show={show.n} text={show.text} onDone={end} />}>
        <Knight url={knightUrl} show={show.n} text={show.text} onDone={end} />
      </Suspense>
    </Cheer.Provider>
  );
}
