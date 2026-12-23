import type { SupabaseClient } from '@supabase/supabase-js';
import { canTeach } from '@/lib/course/days';

// 강사 신청 → 관리자 승인 (CLS-67, DB 202612080001_instructor_requests).
// 모드: 가입하면 학생. 강사 기능(수업 만들기)은 관리자가 승인한 뒤에 열린다.
export type TeacherStatus = 'teacher' | 'pending' | 'rejected' | 'none';

export const TEACHER_STATUS_TEXT: Record<TeacherStatus, string> = {
  teacher: '강사',
  pending: '학생 · 강사 신청 심사 중',
  rejected: '학생 · 강사 신청을 다시 해 주세요(실명 · 강의 분야 필요)',
  none: '학생',
};

export const TEACHER_MESSAGE_MAX = 300;
export const TEACHER_NAME_MAX = 20;
export const TEACHER_SUBJECT_MAX = 40;

export async function teacherStatus(client: SupabaseClient, userId: string, roles: readonly string[]): Promise<TeacherStatus> {
  if (canTeach(roles)) return 'teacher';
  const { data } = await client.from('instructor_requests').select('status').eq('user_id', userId).maybeSingle();
  const status = (data as { status?: string } | null)?.status;
  return status === 'pending' ? 'pending' : status === 'rejected' ? 'rejected' : 'none';
}

export function cleanTeacherMessage(raw: unknown): string {
  return typeof raw === 'string' ? raw.normalize('NFC').trim().slice(0, TEACHER_MESSAGE_MAX) : '';
}

const oneLine = (raw: unknown, max: number) => (typeof raw === 'string' ? raw.normalize('NFC').replace(/\s+/g, ' ').trim().slice(0, max) : '');

// 2026-12-23 사용자: 「강사신청하는 사람들은 실명이랑 강의 종목 적게 하는게 좋을거같아, 실명을 모르니 내가 승인해주기 좀 그래」
// 실명·강의 분야는 필수. DB를 바꾸지 않으려고 신청 글(message) 앞에 두 줄로 붙여 저장한다 — 관리자 신청 목록에 그대로 보인다.
export function buildTeacherRequest(body: { name?: unknown; subject?: unknown; message?: unknown } | null): { ok: true; message: string } | { ok: false; message: string } {
  const name = oneLine(body?.name, TEACHER_NAME_MAX);
  const subject = oneLine(body?.subject, TEACHER_SUBJECT_MAX);
  if (name.length < 2) return { ok: false, message: '실명을 2자 이상 적어 주세요.' };
  if (subject.length < 2) return { ok: false, message: '강의 분야를 2자 이상 적어 주세요.' };
  const extra = cleanTeacherMessage(body?.message);
  return { ok: true, message: `실명: ${name}\n강의 분야: ${subject}${extra ? `\n${extra}` : ''}`.slice(0, TEACHER_MESSAGE_MAX) };
}

export async function requestTeacher(client: SupabaseClient, message: string): Promise<{ ok: true; status: TeacherStatus } | { ok: false; message: string }> {
  const { data, error } = await client.rpc('request_instructor', { p_message: message });
  if (error) return { ok: false, message: error.code === '42501' ? '로그인이 필요해요.' : '신청하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  return { ok: true, status: data === 'approved' ? 'teacher' : 'pending' };
}
