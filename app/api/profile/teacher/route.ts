import { buildTeacherRequest, requestTeacher } from '@/lib/auth/teacherRequest';
import { rejectCrossSite } from '@/lib/rateLimit';
import { createUserClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

// 강사 신청 (CLS-67). 역할은 바뀌지 않고 신청만 남는다 — 관리자가 승인하면 강사 기능이 열린다.
export async function POST(request: Request) {
  const cross = rejectCrossSite(request);
  if (cross) return cross;
  const body = await request.json().catch(() => null) as { name?: unknown; subject?: unknown; message?: unknown } | null;
  const client = await createUserClient();
  const { data } = await client.auth.getUser();
  if (!data.user) return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
  const built = buildTeacherRequest(body);
  if (!built.ok) return Response.json({ message: built.message }, { status: 400 });
  const result = await requestTeacher(client, built.message);
  return result.ok ? Response.json({ status: result.status }) : Response.json({ message: result.message }, { status: 400 });
}
