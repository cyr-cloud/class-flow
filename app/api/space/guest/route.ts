import { createClient } from '@supabase/supabase-js';
import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { openGuestToken } from '@/lib/space/guestToken';

export const dynamic = 'force-dynamic';

// 초대 손님(GAME-281): { ticket } 마을 서버가 서명한 손님 표를 확인하고, 그 존의 퀴즈 · 가게 · 미션을 15분 연다(DB zone_guest_set, service_role 전용).
// 존에 있는 동안 화면이 10분마다 다시 받는다. 물건 사기 · 내 채널 · 방탈출은 열리지 않는다.
export async function POST(req: Request) {
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkGame();
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  const secret = process.env.CHAT_TOKEN_SECRET, url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || secret.length < 32 || !url || !key) return Response.json({ message: '마을 연결을 준비 중이에요.' }, { status: 503 });
  const body = await req.json().catch(() => null) as { ticket?: unknown } | null;
  const zone = openGuestToken(secret, body?.ticket, me.userId);
  if (!zone) return Response.json({ message: '초대를 확인하지 못했어요.' }, { status: 403 });
  const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await admin.rpc('zone_guest_set', { p_user: me.userId, p_zone: zone });
  return error ? Response.json({ message: '문제를 열지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 }) : Response.json({ zone }, { headers: { 'Cache-Control': 'private, no-store' } });
}
