import { authConfig } from '@/lib/auth/config';
import { createUserClient } from '@/lib/supabase/server';

// 로그인 연장을 한 곳에서 미리 한다 (2026-12-18 사용자 「왜케 불안정해」 → 멈춤 원인 조사).
// 마을 화면은 여러 창이 동시에 서버를 부르는데, 로그인 표(1시간)가 끝나는 순간 그 요청들이 같은 갱신 표로
// 한꺼번에 연장을 시도하다 「Too many concurrent token refresh requests」(409)로 실패했다.
// 브라우저(AuthKeepAlive)가 몇 분마다 여기만 부르고, 남은 시간이 15분 아래면 여기서 한 번만 미리 연장한다.
// 그래서 다른 요청들은 만료된 표를 들고 오지 않는다.
export const dynamic = 'force-dynamic';

const EARLY_MS = 15 * 60 * 1000;

export async function POST() {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!authConfig()) return Response.json({ ok: false }, { headers });
  try {
    const client = await createUserClient();
    const { data } = await client.auth.getSession();
    const session = data.session;
    if (!session) return Response.json({ ok: false }, { headers });
    const left = (session.expires_at ?? 0) * 1000 - Date.now();
    if (left < EARLY_MS) await client.auth.refreshSession();
    return Response.json({ ok: true }, { headers });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers });
  }
}
