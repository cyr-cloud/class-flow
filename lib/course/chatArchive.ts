import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readTranscript } from '@/lib/ops/chat';
import { nextCursor, type ChatLine, type SessionLog } from './chatLog';

// CLS-106 수업 채팅 기록 · 수업 중 운영자 열람.
// 1) 읽어도 되나: DB 함수 day_chat_access(로그인한 본인 기준, docs/sql/20261224_class_day_chat_archive.sql)가
//    그 차시의 실시간 수업 코드를 주면 읽는다. 주강사 · 관리자 · 그 과정 운영자, 또는 공개를 켠 차시의 그 과정 학생.
// 2) 글: 그때만 앱 서버가 비밀값으로 마을 서버 /transcript를 부른다(lib/ops/chat.ts). 브라우저는 마을 서버에 직접 묻지 못한다.

export interface DayChatAccess { codes: { code: string; live: boolean }[]; staff: boolean }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 한 수업에서 이어 읽는 최대 페이지(100개씩). 마을 서버 한도 20,000개와 같다 */
const MAX_PAGES = 200;

/** 읽을 수 없으면 null. DB 함수가 아직 없으면(마이그레이션 전) 운영진만 예전 방식(can_view_course)으로 */
export async function dayChatAccess(client: SupabaseClient, dayId: string): Promise<DayChatAccess | null> {
  if (!UUID.test(dayId)) return null;
  const { data, error } = await client.rpc('day_chat_access', { p_day: dayId });
  if (!error) {
    const rows = (Array.isArray(data) ? data : []) as { code: unknown; live: unknown; staff: unknown }[];
    const codes = rows.filter((r) => typeof r.code === 'string').map((r) => ({ code: r.code as string, live: r.live === true }));
    return codes.length ? { codes, staff: rows.some((r) => r.staff === true) } : null;
  }
  // 마이그레이션 전: 학생 공개는 없다. 운영진(can_view_course)만, 차시 줄은 RLS로 읽힌 것만
  const day = await client.from('class_days').select('course_id, live_code, past_live_codes').eq('id', dayId).maybeSingle();
  if (day.error || !day.data) return null;
  const ok = await client.rpc('can_view_course', { target: day.data.course_id });
  if (ok.error || ok.data !== true) return null;
  const liveCode = (day.data.live_code as string | null) ?? null;
  const past = ((day.data.past_live_codes ?? []) as string[]).filter((c) => c !== liveCode);
  const codes = [...past.map((code) => ({ code, live: false })), ...(liveCode ? [{ code: liveCode, live: true }] : [])];
  return codes.length ? { codes, staff: true } : null;
}

/** 한 수업의 채팅 전체(옛 것부터). 마을 서버에 못 닿으면 null */
export async function readSessionLog(code: string, live: boolean): Promise<SessionLog | null> {
  const pages: ChatLine[][] = [];
  let before: string | null = null, cut = false;
  for (let i = 0; i < MAX_PAGES; i++) {
    const page = await readTranscript(code, before);
    if (!page) { if (i === 0) return null; cut = true; break; }
    pages.push(page.messages);
    if (!page.hasMore) break;
    const next = nextCursor(page.messages, before);
    if (!next) { cut = true; break; } // 예전 마을 서버: 최근 100개만
    before = next;
    if (i === MAX_PAGES - 1) cut = true;
  }
  return { code, live, messages: pages.reverse().flat(), cut };
}

/** 수업 중 지켜보기: 지금 붙은 수업의 최근 100개만 */
export async function readRecent(code: string): Promise<ChatLine[] | null> {
  return (await readTranscript(code))?.messages ?? null;
}

export async function readDayLogs(access: DayChatAccess): Promise<{ logs: SessionLog[]; failed: number }> {
  const results = await Promise.all(access.codes.map((c) => readSessionLog(c.code, c.live)));
  return { logs: results.filter((r): r is SessionLog => r !== null), failed: results.filter((r) => r === null).length };
}
