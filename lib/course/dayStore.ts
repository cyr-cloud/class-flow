// 일자 · 과정 홈 칸 · 강사 메모 DB 읽기·쓰기 (CLS-00). 사용자 세션 클라이언트로 부르므로
// 쓰기는 RLS(can_manage_course: 관리자 또는 주인 강사)가 막는다. 학생은 *_for_viewer 함수로만 읽는다.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { ClassDay, CourseBlock, DayInput, MyCourse } from './days';
import type { Lesson } from './model';
import type { WriteResult } from './store';

const DAY_COLUMNS = 'id, course_id, day, title, time_text, kind, summary, deck_url, deck_name, html_url, extras, visible, updated_at';
const BLOCK_COLUMNS = 'id, course_id, kind, title, body_md, links, position, visible, updated_at';

function dayWriteError(error: { code?: string }): WriteResult {
  if (error.code === '23505') return { ok: false, field: 'day', message: '이 날짜는 이미 있어요.' };
  if (error.code === '42501') return { ok: false, message: '이 과정을 관리하는 강사만 할 수 있어요.' };
  if (error.code === '23514') return { ok: false, message: '입력 형식을 확인해 주세요.' };
  return { ok: false, message: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.' };
}

/** 강사 마이페이지 「내 과정」 — 내가 주인인 과정(관리자는 전부) */
export async function listMyCourses(client: SupabaseClient): Promise<MyCourse[]> {
  const { data, error } = await client.rpc('my_courses');
  return error || !data ? [] : (data as MyCourse[]);
}

export async function listDays(client: SupabaseClient, courseId: string): Promise<ClassDay[]> {
  const { data } = await client.from('class_days').select(DAY_COLUMNS).eq('course_id', courseId).order('day');
  return (data as ClassDay[] | null) ?? [];
}

export async function getDay(client: SupabaseClient, courseId: string, day: string): Promise<ClassDay | null> {
  const { data } = await client.from('class_days').select(DAY_COLUMNS).eq('course_id', courseId).eq('day', day).maybeSingle();
  return (data as ClassDay | null) ?? null;
}

export async function createDay(client: SupabaseClient, courseId: string, input: DayInput): Promise<WriteResult> {
  const { data, error } = await client.from('class_days').insert({ ...input, course_id: courseId }).select('id').single();
  return error ? dayWriteError(error) : { ok: true, id: data.id };
}

export async function updateDay(client: SupabaseClient, id: string, input: DayInput): Promise<WriteResult> {
  const { data, error } = await client.from('class_days').update(input).eq('id', id).select('id');
  if (error) return dayWriteError(error);
  return data.length ? { ok: true, id } : { ok: false, message: '일자를 찾지 못했어요.' };
}

export async function deleteDay(client: SupabaseClient, id: string): Promise<boolean> {
  const { data, error } = await client.from('class_days').delete().eq('id', id).select('id');
  return !error && data.length > 0;
}

/** 일자에 붙은 실습(차시) — 일자 안 순서 */
export async function listDayLessons(client: SupabaseClient, dayId: string): Promise<Lesson[]> {
  const { data } = await client
    .from('lessons')
    .select('id, course_id, number, title, guide_md, example_image_url, short_code, updated_at, day_id, code, day_position')
    .eq('day_id', dayId)
    .order('day_position')
    .order('number');
  return (data as Lesson[] | null) ?? [];
}

export async function listBlocks(client: SupabaseClient, courseId: string): Promise<CourseBlock[]> {
  const { data } = await client.from('course_blocks').select(BLOCK_COLUMNS).eq('course_id', courseId).order('position').order('updated_at');
  return (data as CourseBlock[] | null) ?? [];
}

/** 학생용: 강의 보기 규칙 그대로(공개 · 열쇠 링크 · 주인 미리보기). 숨긴 일자·칸은 관리하는 사람에게만 */
export async function daysForViewer(client: SupabaseClient, slug: string, key: string | null): Promise<ClassDay[]> {
  const { data, error } = await client.rpc('days_for_viewer', { p_slug: slug, p_key: key });
  return error || !data ? [] : (data as ClassDay[]);
}

export async function blocksForViewer(client: SupabaseClient, slug: string, key: string | null): Promise<CourseBlock[]> {
  const { data, error } = await client.rpc('blocks_for_viewer', { p_slug: slug, p_key: key });
  return error || !data ? [] : (data as CourseBlock[]);
}

/** 강사 전용 메모(과정 전체: dayId 없음). RLS가 관리하는 사람만 읽고 쓰게 한다 */
export async function getNote(client: SupabaseClient, courseId: string, dayId: string | null): Promise<string> {
  let q = client.from('course_notes').select('body_md').eq('course_id', courseId);
  q = dayId ? q.eq('day_id', dayId) : q.is('day_id', null);
  const { data } = await q.maybeSingle();
  return (data as { body_md: string } | null)?.body_md ?? '';
}

export async function saveNote(client: SupabaseClient, courseId: string, dayId: string | null, body: string): Promise<boolean> {
  let q = client.from('course_notes').select('id').eq('course_id', courseId);
  q = dayId ? q.eq('day_id', dayId) : q.is('day_id', null);
  const { data: found } = await q.maybeSingle();
  const { error } = found
    ? await client.from('course_notes').update({ body_md: body }).eq('id', (found as { id: string }).id)
    : await client.from('course_notes').insert({ course_id: courseId, day_id: dayId, body_md: body });
  return !error;
}
