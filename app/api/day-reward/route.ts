import { currentUser } from '@/lib/supabase/server';
import { claimDayReward } from '@/lib/live/dayReward';

// 수업 참여 보상 발자국 받기 (CLS-139). 로그인한 본인만, 그날 수업에 참여한 기록이 있을 때 한 번.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin;
  if (!origin || (origin !== site && origin !== new URL(request.url).origin)) return Response.json({ result: 'error' }, { status: 403 });
  const dayId = String((await request.json().catch(() => null))?.dayId ?? '');
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(dayId)) return Response.json({ result: 'error' }, { status: 400 });
  const user = await currentUser();
  if (!user) return Response.json({ result: 'login' }, { status: 401 });
  return Response.json({ result: await claimDayReward(dayId, user.id).catch(() => 'error') });
}
