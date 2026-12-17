import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { topNeeds, type TitleMetric, type TitleStats } from './titles';

// 마을 칭호(GAME-213): 기록 세기 · 단 칭호 저장은 DB 함수가 한다(yuco-store 202612170040).
// DB에 함수가 아직 없으면(적용 전) null → 관리자 칭호만 예전처럼 보인다.

export interface MyTitles { stats: TitleStats; /** 고른 칭호. null이면 고른 적 없음, ''이면 안 단다 */ chosen: string | null; /** 지금 사는 집 가운데 가장 높은 등급(GAME-211 이름표 집 표시). 없으면 0 */ home: number }

/** 내 기록과 고른 칭호. lv · admin은 앱이 아는 값으로 채운다 */
export async function readTitles(more: { level?: number; admin: boolean }): Promise<MyTitles | null> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('my_titles');
    if (error || !data || typeof data.stats !== 'object') return null;
    const stats: TitleStats = {}; let home = 0;
    for (const [k, v] of Object.entries(data.stats as Record<string, unknown>)) if (Number.isFinite(Number(v))) stats[k as TitleMetric] = Number(v);
    // 집 기록(GAME-211)은 따로 센다(docs/sql/20261217_house_rent.sql my_house_titles). 함수가 아직 없으면 0으로 둔다
    const house = await (await createUserClient({ readOnly: true })).rpc('my_house_titles');
    if (!house.error && house.data && typeof house.data === 'object') for (const [k, v] of Object.entries(house.data as Record<string, unknown>)) { if (k === 'home') home = Math.max(0, Math.min(5, Math.floor(Number(v)) || 0)); else if (Number.isFinite(Number(v))) stats[k as TitleMetric] = Number(v); }
    return { stats: { ...stats, lv: more.level ?? 0, admin: more.admin ? 1 : 0 }, chosen: typeof data.chosen === 'string' ? data.chosen : null, home };
  } catch {
    return null;
  }
}

/** 단 칭호 바꾸기(''은 떼기). 얻었는지는 부르는 쪽에서 먼저 확인한다. 막히면 오류 글 */
export async function chooseTitle(id: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('set_my_title', { p_title: id });
  return error ? (error.code === 'P0001' || error.code === '22023' ? error.message : '칭호를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** 관리자 알림: 줄마다 맨 윗단계에 닿은 학생 수(없으면 빈 값). 윗단계 칭호를 만들 때를 알려 준다 */
export async function readTitleTops(): Promise<Partial<Record<TitleMetric, number>>> {
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('title_tops', { p_needs: topNeeds() });
    return error || !data || typeof data !== 'object' ? {} : (data as Partial<Record<TitleMetric, number>>);
  } catch {
    return {};
  }
}
