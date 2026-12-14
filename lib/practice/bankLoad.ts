import 'server-only';
import { redirect } from 'next/navigation';
import { checkGame } from '@/lib/auth/game';

/** 문제은행 화면은 로그인 회원만(빈칸 놀이터와 같다). 훈련장 DB는 읽지 않는다 */
export async function bankUser(next: string): Promise<string> {
  const me = await checkGame();
  if (me.access === 'anonymous' || !me.userId) redirect('/login?next=' + encodeURIComponent(next));
  return me.userId;
}
