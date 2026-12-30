import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { readPeriods } from './server';

// CLS-65 · 2026-12-08 사용자 「실시간 수업에서 올리든 복습에서 올리든 같은 갤러리에 저장되어야지, 같은 실습이면」
// 차시에 붙은 실시간 수업(지금 코드, 없으면 마지막으로 끝낸 수업)을 찾아 그 수업의 실습 목록과 결과물 수를 준다.
// 차시 페이지의 실습가이드·실습갤러리가 이 목록을 그대로 써서, 수업 중·복습·차시 페이지 어디서 올려도
// 같은 실습이면 같은 곳(그 수업의 실습 결과물)에 모인다.

/** code: 그 실습이 있는 수업 화면(섹션을 쓰면 그 섹션), period: 섹션 이름(CLS-137) */
export interface DayLab { code: string; period: string; slideNo: number; labNo: number | null; title: string; count: number }
/** deck: 수업 화면에 교안이 올라가 있는지 — 없으면 다시 보기 화면이 비어 있다 */
export interface DayLive { code: string; live: boolean; deck: boolean; labs: DayLab[] }

const CODE = /^[a-z0-9]{8,16}$/;

/** 차시에 붙은 실시간 수업 코드 — 지금 코드, 없으면 마지막으로 끝낸 수업 */
export async function dayCode(dayId: string): Promise<{ code: string; live: boolean } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.from('class_days').select('live_code, past_live_codes').eq('id', dayId).maybeSingle();
  if (error || !data) return null;
  const row = data as { live_code: string | null; past_live_codes: string[] | null };
  const live = !!row.live_code && CODE.test(row.live_code);
  const code = live ? row.live_code! : [...(row.past_live_codes ?? [])].reverse().find((c) => CODE.test(c));
  return code ? { code, live } : null;
}

export async function dayLive(dayId: string): Promise<DayLive | null> {
  const found = await dayCode(dayId);
  if (!found) return null;
  const { code, live } = found;
  const periods = await readPeriods(code).catch(() => null) ?? [];
  const labs = periods.flatMap((p) => (p.state.deck?.slides ?? [])
    .filter((s) => s.kind === 'lab')
    .sort((a, b) => (a.labNo ?? 0) - (b.labNo ?? 0))
    .map((s) => ({ code: p.code, period: p.label, slideNo: s.slideNo, labNo: s.labNo ?? null, title: s.title, count: (p.state.posts ?? []).filter((x) => x.slideNo === s.slideNo).length })));
  return { code, live, deck: periods.some((p) => !!p.state.deck), labs };
}

/** 수업 화면을 복습으로 연다. slideNo가 있으면 그 장부터, gallery면 그 실습 결과물 창까지 연다 */
export function reviewHref(code: string, slideNo?: number, gallery = false): string {
  const p = slideNo ? `&p=${slideNo}` : '';
  return `/student/${encodeURIComponent(code)}?review=1${p}${gallery && slideNo ? '&lab=1' : ''}`;
}
