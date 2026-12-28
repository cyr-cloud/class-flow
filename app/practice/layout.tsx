import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { tabMetadata } from '@/lib/share/tabs';
import PracticeFocus from '@/components/practice/PracticeFocus';
import PracticeCheerProvider from '@/components/practice/PracticeCheer';
import { checkGame } from '@/lib/auth/game';
import { characterFiles } from '@/lib/characters/files';

export const metadata: Metadata = tabMetadata('practice', '배움 오솔길 — ClassFlow');

// 배움 오솔길 전체에 한 번 붙는 것들.
//  - 집중 타이머(PRAC-25): 여기 두어야 문제를 넘겨도 끊기지 않는다. 마을 회원(checkGame().open)만 집중왕에 기록, 아니면 타이머만
//  - 정답 축하 치즈 기사(PRAC-27): 모든 문제 화면이 usePracticeCheer()로 부른다. 그림은 마을 회원에게만 서명해 보낸다(GAME-117과 같다)
// 비로그인은 각 화면이 로그인으로 보낸다.
export default async function PracticeRootLayout({ children }: { children: ReactNode }) {
  const me = await checkGame();
  // 기다리지 않고 약속으로 넘긴다 — 서명 목록이 식어 있을 때도 첫 화면이 늦어지지 않게
  const knight = me.open ? characterFiles().then((f) => f?.url.get('space/npc-knight.webp')).catch(() => undefined) : Promise.resolve(undefined);
  return (
    <PracticeCheerProvider knightUrl={knight}>
      {me.access !== 'anonymous' && <PracticeFocus record={me.open} />}
      {children}
    </PracticeCheerProvider>
  );
}
