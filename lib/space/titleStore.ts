import 'server-only';
import { createUserClient } from '@/lib/supabase/server';
import { topNeeds, type TitleMetric, type TitleStats } from './titles';

// 마을 칭호(GAME-213): 기록 세기 · 단 칭호 저장은 DB 함수가 한다(yuco-store 202612170040).
// DB에 함수가 아직 없으면(적용 전) null → 관리자 칭호만 예전처럼 보인다.

export interface MyTitles { stats: TitleStats; /** 고른 칭호. null이면 고른 적 없음, ''이면 안 단다 */ chosen: string | null; /** 이미 알린 칭호(GAME-224). null이면 알린 적 없음, undefined면 DB 함수가 아직 옛것(알림 안 함) */ seen?: string[] | null; /** 지금 사는 집 가운데 가장 높은 등급(GAME-211 이름표 집 표시). 없으면 0 */ home: number }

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
    // AI 갤러리 기록(GAME-233, yuco-store 202612190010 my_gallery_titles): 출품 주 수 · 1등 수. 함수가 아직 없으면 0
    const gallery = await (await createUserClient({ readOnly: true })).rpc('my_gallery_titles');
    if (!gallery.error && gallery.data && typeof gallery.data === 'object') for (const k of ['aientry', 'aiwin', 'subs'] as const) { const v = Number((gallery.data as Record<string, unknown>)[k]); if (Number.isFinite(v)) stats[k] = v; }
    // 골목 가게 단골 도장(GAME-361, yuco-store 202701022300 my_golmok_titles). 함수가 아직 없으면 0
    const stamps = await (await createUserClient({ readOnly: true })).rpc('my_golmok_titles');
    if (!stamps.error && stamps.data && typeof stamps.data === 'object') for (const [k, v] of Object.entries(stamps.data as Record<string, unknown>)) if (/^gs[a-z]{3,9}$/.test(k) && Number.isFinite(Number(v))) stats[k as TitleMetric] = Number(v);
    // 해결한 사건(GAME-292, yuco-store 202612250110 my_case_titles). 함수가 아직 없으면 0
    const solved = await (await createUserClient({ readOnly: true })).rpc('my_case_titles');
    if (!solved.error && solved.data && typeof solved.data === 'object') for (const [k, v] of Object.entries(solved.data as Record<string, unknown>)) if (/^case[a-z]{2}\d{2}$/.test(k) && Number(v) > 0) stats[k as TitleMetric] = 1;
    return { stats: { ...stats, lv: more.level ?? 0, admin: more.admin ? 1 : 0 }, chosen: typeof data.chosen === 'string' ? data.chosen : null, home,
      ...('seen' in data ? { seen: Array.isArray(data.seen) ? (data.seen as unknown[]).filter((x): x is string => typeof x === 'string') : null } : {}) };
  } catch {
    return null;
  }
}

/** 단 칭호 바꾸기(''은 떼기). 얻었는지는 부르는 쪽에서 먼저 확인한다. 막히면 오류 글 */
export async function chooseTitle(id: string): Promise<string | null> {
  const { error } = await (await createUserClient()).rpc('set_my_title', { p_title: id });
  return error ? (error.code === 'P0001' || error.code === '22023' ? error.message : '칭호를 바꾸지 못했어요. 잠시 뒤 다시 해 주세요.') : null;
}

/** 새 칭호를 알렸다고 적는다(GAME-224). 실패해도 다음 입장 때 다시 알릴 뿐이라 조용히 넘어간다 */
/** first: 알린 적 없는 사람의 첫 기록(빈 목록이어도 적어 둔다) */
export async function markTitlesSeen(ids: string[], first = false): Promise<boolean> {
  if (!ids.length && !first) return true;
  try {
    const { error } = await (await createUserClient()).rpc('mark_titles_seen', { p_ids: ids.slice(0, 400) });
    return !error;
  } catch {
    return false;
  }
}

/** 관리자 알림 결과는 10분 동안 다시 쓴다: title_tops는 모든 학생의 기록을 다 세서 무겁다(GAME-224, 2026-12-18 운영 DB 과부하 뒤) */
let topsCache: { at: number; value: Partial<Record<TitleMetric, number>> } | null = null;
const TOPS_TTL_MS = 10 * 60 * 1000;

/** 관리자 알림: 줄마다 맨 윗단계에 닿은 학생 수(없으면 빈 값). 윗단계 칭호를 만들 때를 알려 준다 */
export async function readTitleTops(): Promise<Partial<Record<TitleMetric, number>>> {
  if (topsCache && Date.now() - topsCache.at < TOPS_TTL_MS) return topsCache.value;
  try {
    const { data, error } = await (await createUserClient({ readOnly: true })).rpc('title_tops', { p_needs: topNeeds() });
    if (error || !data || typeof data !== 'object') return {};
    topsCache = { at: Date.now(), value: data as Partial<Record<TitleMetric, number>> };
    return topsCache.value;
  } catch {
    return {};
  }
}
