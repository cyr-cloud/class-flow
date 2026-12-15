import type { ReactNode } from 'react';
import PracticeFocus from '@/components/practice/PracticeFocus';
import { checkGame } from '@/lib/auth/game';

// 배움 오솔길 전체에 한 번 붙는 집중 타이머(PRAC-25). 여기 두어야 문제를 넘겨도 타이머가 끊기지 않는다.
// 마을 회원(checkGame().open)만 명예의 전당 집중왕에 기록하고, 아니면 타이머만 돈다. 비로그인은 각 화면이 로그인으로 보낸다.
export default async function PracticeRootLayout({ children }: { children: ReactNode }) {
  const me = await checkGame();
  return (
    <>
      {me.access !== 'anonymous' && <PracticeFocus record={me.open} />}
      {children}
    </>
  );
}
