// CLS-75 과정별 운영자(수업 참여 현황 보기) 주고 빼기 — 노션 공유처럼 메일로.
// 실제 권한 검사·계정 찾기는 DB 함수(admin_*_course_operator, yuco-store 202612100005)가 한다.
// 여기는 입력 정리와 DB 응답 → 화면 문구 변환, 그리고 함수 호출만.
import type { SupabaseClient } from '@supabase/supabase-js';

export type CourseOperator = { userId: string; nickname: string | null; email: string; addedAt: string };
export type OperatorResult = { ok: boolean; message: string };

const MAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** 메일 칸 입력 정리: 앞뒤 공백을 지우고 소문자로. 모양이 틀리면 null */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const mail = raw.trim().toLowerCase();
  return mail.length <= 254 && MAIL.test(mail) ? mail : null;
}

/** DB 함수가 돌려준 jsonb → 화면 문구. 모르는 모양이면 일반 실패 문구 */
export function operatorResult(data: unknown): OperatorResult {
  const r = (data ?? {}) as { ok?: unknown; message?: unknown };
  if (typeof r.message === 'string' && r.message) return { ok: r.ok === true, message: r.message };
  return { ok: false, message: '처리하지 못했어요. 잠시 후 다시 시도해 주세요.' };
}

/** 목록 행 정리(이름 없으면 null, 지정 순서 유지) */
export function toOperators(rows: unknown): CourseOperator[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((x) => x && typeof x.user_id === 'string' && typeof x.email === 'string')
    .map((x) => ({ userId: x.user_id, nickname: typeof x.nickname === 'string' && x.nickname ? x.nickname : null, email: x.email, addedAt: String(x.added_at ?? '') }));
}

export async function listOperators(client: SupabaseClient, courseId: string): Promise<CourseOperator[]> {
  const { data, error } = await client.rpc('admin_course_operators', { p_course: courseId });
  return error ? [] : toOperators(data);
}

export async function addOperator(client: SupabaseClient, courseId: string, email: string): Promise<OperatorResult> {
  const { data, error } = await client.rpc('admin_add_course_operator', { p_course: courseId, p_email: email });
  if (error) return { ok: false, message: error.code === '42501' ? '관리자만 할 수 있어요.' : '추가하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  return operatorResult(data);
}

export async function removeOperator(client: SupabaseClient, courseId: string, userId: string): Promise<OperatorResult> {
  const { data, error } = await client.rpc('admin_remove_course_operator', { p_course: courseId, p_user: userId });
  if (error) return { ok: false, message: error.code === '42501' ? '관리자만 할 수 있어요.' : '빼지 못했어요. 잠시 후 다시 시도해 주세요.' };
  return operatorResult(data);
}
