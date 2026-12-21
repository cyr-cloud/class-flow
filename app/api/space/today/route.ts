import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { createUserClient } from '@/lib/supabase/server';
import { TODAY_KEYS, type TodayProgress } from '@/lib/space/todayProgress';

export const dynamic = 'force-dynamic';

// 존마다 오늘 미션 진행(할 거리 창 · 스튜디오 이름표 위 「? 1/3」). DB today_progress가 센다
export async function GET() {
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkGame({ readOnly: true });
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  const { data, error } = await (await createUserClient()).rpc('today_progress');
  if (error || !data || typeof data !== 'object') return Response.json({ message: '불러오지 못했어요.' }, { status: 503 });
  const today: TodayProgress = {};
  for (const k of TODAY_KEYS) {
    const v = (data as Record<string, { done?: unknown; total?: unknown }>)[k];
    if (v) today[k] = { done: Number(v.done) || 0, total: Number(v.total) || 0 };
  }
  return Response.json({ today }, { headers: { 'Cache-Control': 'private, no-store' } });
}
