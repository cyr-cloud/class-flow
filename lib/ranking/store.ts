import { createUserClient } from '@/lib/supabase/server';
import { parseRanking, type LevelRanking } from './model';

/** 레벨 랭킹을 읽는다. 로그인하지 않았거나 게임을 쓸 수 없거나 못 읽으면 null */
export async function readLevelRanking(): Promise<LevelRanking | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('level_ranking');
    return error ? null : parseRanking(data);
  } catch {
    return null;
  }
}

/** 내 이름을 레벨 랭킹에서 숨기거나 다시 보이게 한다 */
export async function setRankingHidden(hidden: boolean): Promise<boolean> {
  try {
    const { error } = await (await createUserClient()).rpc('set_ranking_hidden', { p_hidden: hidden });
    return !error;
  } catch {
    return false;
  }
}
