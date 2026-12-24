import { authConfig } from '@/lib/auth/config';
import { createUserClient } from '@/lib/supabase/server';
import { listCourseBoard } from '@/lib/course/courseBoardStore';

export const dynamic = 'force-dynamic';

// 오피스 「내 과정」 게시판(GAME-285). 로그인한 본인이 주강사 · 보조강사 · 운영매니저 · 학생인 과정만 돌려준다.
// 누구 것을 볼지 고르는 입력은 받지 않는다 — 항상 세션의 본인.
export async function GET() {
  if (!authConfig()) return Response.json({ message: '로그인 서비스를 준비 중입니다.' }, { status: 503 });
  const client = await createUserClient({ readOnly: true });
  const courses = await listCourseBoard(client);
  if (courses === null) return Response.json({ message: '로그인하면 내 과정이 보여요.' }, { status: 401 });
  return Response.json({ courses }, { headers: { 'Cache-Control': 'private, no-store' } });
}
