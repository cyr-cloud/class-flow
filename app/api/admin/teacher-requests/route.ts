import { adminApiGuard } from '@/lib/auth/admin';
import { rejectCrossSite } from '@/lib/rateLimit';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// 관리자: 강사 신청 승인·거절 (CLS-67). 권한은 DB 함수(admin_decide_instructor)가 한 번 더 본다.
export async function POST(request: Request) {
  const cross = rejectCrossSite(request);
  if (cross) return cross;
  const denied = await adminApiGuard();
  if (denied) return denied;
  const body = await request.json().catch(() => null) as { userId?: unknown; approve?: unknown } | null;
  const userId = typeof body?.userId === 'string' && /^[0-9a-f-]{36}$/i.test(body.userId) ? body.userId : null;
  if (!userId || typeof body?.approve !== 'boolean') return Response.json({ message: '요청을 확인해 주세요.' }, { status: 400 });
  const { error } = await (await createUserClient()).rpc('admin_decide_instructor', { p_user: userId, p_approve: body.approve });
  if (error) return Response.json({ message: error.code === 'P0002' ? '이미 처리된 신청이에요.' : '처리하지 못했어요.' }, { status: error.code === 'P0002' ? 409 : 400 });
  return Response.json({ ok: true });
}
