import 'server-only';
import { redirect } from 'next/navigation';
import { checkAdmin, type AdminCheck } from './admin';
import { gameMessage, gameState, type GameState } from './gameState';
import { createUserClient } from '@/lib/supabase/server';

// 캐릭터·마을을 쓸 수 있는가 (GAME-46). 관리자는 언제나, 그 밖의 회원은 관리자가 열어 두었을 때만.
// 판단은 DB 함수가 한다(스위치 + 정지 + 동의 + 닉네임). 여기는 화면을 고르는 용도.
export interface GameCheck extends AdminCheck { open: boolean; state: GameState }

export async function checkGame({ readOnly = true }: { readOnly?: boolean } = {}): Promise<GameCheck> {
  const me = await checkAdmin({ readOnly });
  if (me.access === 'admin') return { ...me, open: true, state: 'open' };
  if (me.access === 'anonymous') return { ...me, open: false, state: 'hidden' };
  const { data, error } = await (await createUserClient({ readOnly })).rpc('game_state_for_me');
  const state = error ? 'hidden' : gameState(data);
  return { ...me, open: state === 'open', state };
}

/** 화면용: 비로그인은 로그인 화면으로 */
export async function requireGamePage(next: string): Promise<GameCheck> {
  const check = await checkGame();
  if (check.access === 'anonymous') redirect('/login?next=' + encodeURIComponent(next));
  return check;
}

/** API용: 쓸 수 없으면 돌려줄 응답, 쓸 수 있으면 null */
export async function gameApiGuard(): Promise<Response | null> {
  const check = await checkGame({ readOnly: false });
  if (check.access === 'anonymous') return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
  return check.open ? null : Response.json({ message: gameMessage(check.state) }, { status: 403 });
}
