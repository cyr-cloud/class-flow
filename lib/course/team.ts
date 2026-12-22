// CLS-102 수업 팀: 주강사(과정 주인) · 보조강사 · 운영매니저. 권한 검사와 계정 찾기는 DB 함수
// (can_view_course · my_course_role · course_team · course_add_member · course_remove_member, yuco-store 202612230300)가 한다.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Course } from './model.ts';
import { normalizeEmail, operatorResult, type OperatorResult } from './operators.ts';

export type CourseRole = 'owner' | 'assistant' | 'manager' | 'admin';
export type MemberRole = 'assistant' | 'manager';

export const ROLE_LABEL: Record<CourseRole, string> = {
  owner: '주강사',
  assistant: '보조강사',
  manager: '운영매니저',
  admin: '관리자',
};
export const MEMBER_ROLES: readonly MemberRole[] = ['assistant', 'manager'];

export type TeamMember = { userId: string; nickname: string | null; email: string | null; role: CourseRole; addedAt: string };

export function isCourseRole(v: unknown): v is CourseRole {
  return v === 'owner' || v === 'assistant' || v === 'manager' || v === 'admin';
}

export function isMemberRole(v: unknown): v is MemberRole {
  return v === 'assistant' || v === 'manager';
}

/** course_team 행 정리 */
export function toTeam(rows: unknown): TeamMember[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((x) => x && typeof x.user_id === 'string' && isCourseRole(x.role))
    .map((x) => ({
      userId: x.user_id,
      nickname: typeof x.nickname === 'string' && x.nickname ? x.nickname : null,
      email: typeof x.email === 'string' && x.email ? x.email : null,
      role: x.role,
      addedAt: String(x.added_at ?? ''),
    }));
}

const COURSE_COLUMNS = 'id, slug, title, description, cover_url, channel, external_url, visibility, owner_id, access_key, org, starts_on, ends_on, created_at, updated_at';

/** 수업 관리 페이지용: 내가 볼 수 있는 과정과 내 역할. 고칠 수 있는지는 can_manage_course로 따로 본다 */
export async function getViewableCourse(client: SupabaseClient, slug: string): Promise<{ course: Course; role: CourseRole; canManage: boolean } | null> {
  const { data } = await client.from('courses').select(COURSE_COLUMNS).eq('slug', slug).maybeSingle();
  if (!data) return null;
  const course = data as Course;
  const [{ data: role }, { data: can }] = await Promise.all([
    client.rpc('my_course_role', { p_course: course.id }),
    client.rpc('can_manage_course', { target: course.id }),
  ]);
  if (!isCourseRole(role)) return null;
  return { course, role, canManage: can === true };
}

export async function listTeam(client: SupabaseClient, courseId: string): Promise<TeamMember[]> {
  const { data, error } = await client.rpc('course_team', { p_course: courseId });
  return error ? [] : toTeam(data);
}

export async function addMember(client: SupabaseClient, courseId: string, rawEmail: unknown, rawRole: unknown): Promise<OperatorResult> {
  const email = normalizeEmail(rawEmail);
  if (!email) return { ok: false, message: '메일 주소 모양을 확인해 주세요.' };
  if (!isMemberRole(rawRole)) return { ok: false, message: '역할을 골라 주세요.' };
  const { data, error } = await client.rpc('course_add_member', { p_course: courseId, p_email: email, p_role: rawRole });
  if (error) return { ok: false, message: error.code === '42501' ? '이 수업의 주강사만 할 수 있어요.' : '추가하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  return operatorResult(data);
}

export async function removeMember(client: SupabaseClient, courseId: string, userId: string): Promise<OperatorResult> {
  const { data, error } = await client.rpc('course_remove_member', { p_course: courseId, p_user: userId });
  if (error) return { ok: false, message: error.code === '42501' ? '이 수업의 주강사만 할 수 있어요.' : '빼지 못했어요. 잠시 후 다시 시도해 주세요.' };
  return operatorResult(data);
}

/** 마이페이지 「함께하는 수업」: 내가 팀원(보조강사 · 운영매니저)인 과정 */
export async function listTeamCourses(client: SupabaseClient): Promise<{ course: Pick<Course, 'id' | 'slug' | 'title' | 'org' | 'starts_on' | 'ends_on'>; role: MemberRole }[]> {
  const { data: auth } = await client.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return [];
  const { data: rows } = await client.from('course_operators').select('course_id, role').eq('user_id', uid);
  const mine = ((rows ?? []) as { course_id: string; role: string }[]).filter((r) => isMemberRole(r.role));
  if (mine.length === 0) return [];
  const { data: courses } = await client.from('courses').select('id, slug, title, org, starts_on, ends_on').in('id', mine.map((r) => r.course_id));
  const byId = new Map(((courses ?? []) as Pick<Course, 'id' | 'slug' | 'title' | 'org' | 'starts_on' | 'ends_on'>[]).map((c) => [c.id, c]));
  return mine.flatMap((r) => {
    const course = byId.get(r.course_id);
    return course ? [{ course, role: r.role as MemberRole }] : [];
  });
}
