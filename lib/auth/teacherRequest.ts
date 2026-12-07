import type { SupabaseClient } from '@supabase/supabase-js';
import { canTeach } from '@/lib/course/days';

// 강사 신청 → 관리자 승인 (CLS-67, DB 202612080001_instructor_requests).
// 모드: 가입하면 학생. 강사 기능(수업 만들기)은 관리자가 승인한 뒤에 열린다.
export type TeacherStatus = 'teacher' | 'pending' | 'rejected' | 'none';

export const TEACHER_STATUS_TEXT: Record<TeacherStatus, string> = {
  teacher: '강사',
  pending: '학생 · 강사 신청 심사 중',
  rejected: '학생 · 강사 신청이 거절됐어요',
  none: '학생',
};

export const TEACHER_MESSAGE_MAX = 300;

export async function teacherStatus(client: SupabaseClient, userId: string, roles: readonly string[]): Promise<TeacherStatus> {
  if (canTeach(roles)) return 'teacher';
  const { data } = await client.from('instructor_requests').select('status').eq('user_id', userId).maybeSingle();
  const status = (data as { status?: string } | null)?.status;
  return status === 'pending' ? 'pending' : status === 'rejected' ? 'rejected' : 'none';
}

export function cleanTeacherMessage(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFC').trim().slice(0, TEACHER_MESSAGE_MAX) : '';
}

export async function requestTeacher(client: SupabaseClient, message: string): Promise<{ ok: true; status: TeacherStatus } | { ok: false; message: string }> {
  const { data, error } = await client.rpc('request_instructor', { p_message: message });
  if (error) return { ok: false, message: error.code === '42501' ? '로그인이 필요해요.' : '신청하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  return { ok: true, status: data === 'approved' ? 'teacher' : 'pending' };
}
