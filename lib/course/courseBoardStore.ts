import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { listMyJoins } from '@/lib/live/classJoins';
import { seoulToday } from './days';
import { buildCourseBoard, type BoardCourse, type BoardDay, type BoardRole, type CourseBoardItem } from './courseBoard';

// 오피스 「내 과정」 게시판 읽기(GAME-285). 로그인한 본인 것만 모은다.
// - 주강사: courses.owner_id = 나 / 보조강사 · 운영매니저: course_operators.user_id = 나 (둘 다 본인 세션 클라이언트)
// - 학생: 계정에 저장된 내 수업(class_joins, RLS로 본인 줄만)의 참여 코드 → 그 코드가 붙은 차시 → 과정.
//   차시 · 과정 표는 학생이 직접 못 읽어 service_role로 읽되, 조건은 내 줄에서 나온 코드와 위에서 모은 과정 id뿐이다.
// 브라우저에만 있고 계정에 저장하지 않은 수업은 여기 오지 않는다(내 강의실 「계정에 저장」을 누르면 들어온다).

const CODE = /^[a-z0-9]{8,16}$/;
const UUID = /^[0-9a-f-]{36}$/i;
const COURSE_COLUMNS = 'id, slug, title, org, visibility, access_key';

function serviceClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

/** null = 로그인 안 함 */
export async function listCourseBoard(client: SupabaseClient, now = Date.now()): Promise<CourseBoardItem[] | null> {
  const { data: auth } = await client.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return null;
  const [{ data: owned }, { data: team }, joins] = await Promise.all([
    client.from('courses').select('id').eq('owner_id', uid),
    client.from('course_operators').select('course_id, role').eq('user_id', uid),
    listMyJoins(client),
  ]);
  const roles: { courseId: string; role: BoardRole }[] = [
    ...((owned ?? []) as { id: string }[]).map((c) => ({ courseId: c.id, role: 'owner' as const })),
    ...((team ?? []) as { course_id: string; role: string }[]).filter((r) => r.role === 'assistant' || r.role === 'manager').map((r) => ({ courseId: r.course_id, role: r.role as BoardRole })),
  ];
  const admin = serviceClient();
  if (!admin) return [];
  const codes = [...new Set((joins ?? []).map((j) => j.code).filter((c) => CODE.test(c)))];
  for (let i = 0; i < codes.length; i += 100) {
    const part = codes.slice(i, i + 100).join(',');
    const { data } = await admin.from('class_days').select('course_id').or(`live_code.in.(${part}),past_live_codes.ov.{${part}}`);
    for (const d of (data ?? []) as { course_id: string }[]) roles.push({ courseId: d.course_id, role: 'student' });
  }
  const ids = [...new Set(roles.map((r) => r.courseId).filter((id) => UUID.test(id)))];
  if (!ids.length) return [];
  const today = seoulToday(now);
  const [{ data: courses }, { data: days }] = await Promise.all([
    admin.from('courses').select(COURSE_COLUMNS).in('id', ids),
    admin.from('class_days').select('course_id, day, visible').in('course_id', ids).gte('day', today),
  ]);
  return buildCourseBoard({ roles, courses: (courses ?? []) as BoardCourse[], days: (days ?? []) as BoardDay[], today });
}
