import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import type { BoardData } from '@/components/space/BoardDialog';

// 광장 게시판 (GAME-71): 공지 + 이번 달 MVP. 권한은 DB 함수가 확인한다
export async function readBoard(): Promise<BoardData | null> {
  // 지난달 부문 1~3위 선물(발자국 1,000·500·300, GAME-126)을 아직 안 줬으면 먼저 준다. DB가 한 번만 주므로 매번 불러도 된다(GAME-71)
  await (await createUserClient()).rpc('award_village_mvp').then(() => {}, () => {});
  const { data, error } = await (await createUserClient({ readOnly: true })).rpc('village_board');
  return error || !data ? null : (data as BoardData);
}
/** 관리자 공지 쓰기·지우기. 막히면 오류 글 */
export async function changeNotice(what: 'add' | 'delete', value: string | number): Promise<string | null> {
  const db = await createUserClient();
  const { error } = what === 'add' ? await db.rpc('admin_village_notice', { p_body: String(value) }) : await db.rpc('admin_village_notice_delete', { p_id: Number(value) });
  return error ? (error.code === 'P0001' ? error.message : '바꾸지 못했어요.') : null;
}
