import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { hitsInOrder, openStrikeToken } from './strike';

// 타격 대결(GAME-103) 정산. 사람이 직접 부르지 못하게 duel_strike_settle은 service_role 전용이다.
// 마을 서버 서명을 확인한 뒤에만 부른다. 두 사람이 모두 보내도 한 번만 정산된다(DB가 이미 끝났으면 그대로 둔다).
export async function settleStrike(secret: string, userId: string, id: string, token: unknown): Promise<{ ok: true } | { error: string; status: number }> {
  const t = openStrikeToken(secret, token, userId);
  if (!t || t.duel !== id) return { error: '결과를 확인하지 못했어요.', status: 400 };
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { error: '지금은 결과를 정리할 수 없어요.', status: 503 };
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: row, error: readError } = await admin.from('duels').select('p1, p2, mode').eq('id', id).maybeSingle();
  if (readError || !row || row.mode !== 'strike' || !row.p1 || !row.p2) return { error: '없는 대결이에요.', status: 404 };
  const hits = hitsInOrder(secret, t, row.p1, row.p2);
  if (!hits) return { error: '결과를 확인하지 못했어요.', status: 400 };
  const { error } = await admin.rpc('duel_strike_settle', { p_id: id, p_hits1: hits[0], p_hits2: hits[1] });
  if (error) return { error: error.code === 'P0001' ? error.message : '결과를 정리하지 못했어요. 잠시 뒤 다시 해 주세요.', status: error.code === 'P0001' ? 409 : 503 };
  return { ok: true };
}
