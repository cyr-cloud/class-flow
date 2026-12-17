import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { openTeamStrikeResult, signTeamStrikeGo } from './teamStrikeToken';

// 팀 타격 대결(GAME-206) 서버 쪽. 참가자 목록 읽기와 결과 넣기는 service_role 전용 DB 함수라 사람이 직접 부르지 못한다.
function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

// 같은 판의 시작표는 한 번 만들어 잠깐 기억한다(겨루는 동안 화면이 자주 읽는다)
const made = new Map<string, { token: string; until: number }>();

/** 마을 서버에 가져갈 시작표. 만들 수 없으면 null */
export async function teamStrikeTicket(secret: string, duel: string, start: number, end: number): Promise<string | null> {
  const now = Date.now(), hit = made.get(duel);
  if (hit && hit.until > now) return hit.token;
  const db = admin();
  if (!db) return null;
  const { data, error } = await db.rpc('team_duel_strike_players', { p_id: duel });
  if (error || !Array.isArray(data) || data.length < 2) return null;
  const token = signTeamStrikeGo(secret, duel, data as { user_id: string; side: number }[], start, end);
  for (const [k, v] of made) if (v.until <= now) made.delete(k);
  made.set(duel, { token, until: end + 5000 });
  return token;
}

/** 마을 서버가 서명한 결과를 확인해 DB에 넣는다(방마다 먼저 온 것만 받는다) */
export async function reportTeamStrike(secret: string, token: unknown): Promise<boolean> {
  const r = openTeamStrikeResult(secret, token), db = admin();
  if (!r || !db) return false;
  const { data, error } = await db.rpc('team_duel_strike_report', { p_id: r.duel, p_room: r.room, p_a: r.hits[0], p_b: r.hits[1] });
  return !error && data === true;
}
