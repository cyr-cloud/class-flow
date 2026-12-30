// 일자 · 과정 홈 칸 · 강사 메모 DB 읽기·쓰기 (CLS-00). 사용자 세션 클라이언트로 부르므로
// 쓰기는 RLS(can_manage_course: 관리자 또는 주인 강사)가 막는다. 학생은 *_for_viewer 함수로만 읽는다.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { CourseDay } from './myCourseList.ts';
import { moveInOrder, type BlockInput, type ClassDay, type CourseBlock, type DayInput, type DayLessonInput, type MyCourse, type MyCourseInput } from './days.ts';
import { nextLessonNumber, type Course, type Lesson } from './model.ts';
import type { WriteResult } from './store';

const DAY_COLUMNS = 'id, course_id, day, title, time_text, kind, summary, deck_url, deck_name, html_url, extras, visible, live_code, updated_at';
const BLOCK_COLUMNS = 'id, course_id, kind, title, body_md, links, position, visible, updated_at';

function dayWriteError(error: { code?: string }): WriteResult {
  if (error.code === '23505') return { ok: false, field: 'day', message: '이 날짜는 이미 있어요.' };
  if (error.code === '42501') return { ok: false, message: '이 수업을 관리하는 강사만 할 수 있어요.' };
  if (error.code === '23514') return { ok: false, message: '입력 형식을 확인해 주세요.' };
  return { ok: false, message: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.' };
}

/** 강사 마이페이지 「내 과정」 — 내가 주인인 과정만. my_courses()는 관리자에게 모든 과정을 돌려주지만,
 *  다른 강사의 수업은 관리자 페이지(/admin/courses)에서 본다(2026-12-22 사용자 요청). */
export async function listMyCourses(client: SupabaseClient): Promise<MyCourse[]> {
  const { data: auth } = await client.auth.getUser();
  const uid = auth.user?.id;
  if (!uid) return [];
  const [{ data, error }, { data: owned }] = await Promise.all([
    client.rpc('my_courses'),
    client.from('courses').select('id').eq('owner_id', uid),
  ]);
  if (error || !data || !owned) return [];
  const mine = new Set(owned.map((c: { id: string }) => c.id));
  return (data as MyCourse[]).filter((c) => mine.has(c.id));
}

/** 여러 수업의 차시 날짜만 한 번에(「내 수업」에서 할 수업과 끝난 수업을 나눈다). 한 번에 1,000개씩 */
export async function listDaysOf(client: SupabaseClient, courseIds: string[]): Promise<CourseDay[]> {
  const out: CourseDay[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await client.from('class_days').select('course_id,day,kind,summary').in('course_id', courseIds).order('id').range(from, from + 999);
    out.push(...((data as CourseDay[] | null) ?? []));
    if ((data?.length ?? 0) < 1000) return out;
  }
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
  return data.length ? { ok: true, id } : { ok: false, message: '차시를 찾지 못했어요.' };
}

/** 실시간 수업 코드 붙이기·떼기 (CLS-42).
 *  SEC-02 ①: 이 칸은 DB가 서버 열쇠(service_role)의 쓰기만 받는다. admin은 서버 열쇠 클라이언트이고 RLS를 건너뛰므로
 *  부르는 쪽이 먼저 과정 관리 권한을 확인하고, 여기서는 그 과정의 차시인지 course_id로 한 번 더 좁힌다 */
export async function setDayLiveCode(admin: SupabaseClient, courseId: string, id: string, code: string | null): Promise<boolean> {
  const { data, error } = await admin.from('class_days').update({ live_code: code }).eq('id', id).eq('course_id', courseId).select('id');
  return !error && !!data?.length;
}

/** 「실시간 수업 끝내기」(CLS-63b): 지금 코드를 지난 수업 코드(past_live_codes)로 옮긴다.
 *  끝난 수업도 학생 「내 강의실」에서 과정 → 차시로 묶이게 한다. 쓰기는 setDayLiveCode와 같은 규칙(SEC-02 ①) */
export async function endDayLiveCode(admin: SupabaseClient, courseId: string, id: string): Promise<boolean> {
  const { data } = await admin.from('class_days').select('live_code, past_live_codes').eq('id', id).eq('course_id', courseId).maybeSingle();
  if (!data) return false;
  const row = data as { live_code: string | null; past_live_codes: string[] | null };
  const past = row.past_live_codes ?? [];
  const next = row.live_code && !past.includes(row.live_code) ? [...past, row.live_code].slice(-200) : past;
  const { data: done, error } = await admin.from('class_days').update({ live_code: null, past_live_codes: next }).eq('id', id).eq('course_id', courseId).select('id');
  return !error && !!done?.length;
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

function blockWriteError(error: { code?: string }): WriteResult {
  if (error.code === '42501') return { ok: false, message: '이 수업을 관리하는 강사만 할 수 있어요.' };
  if (error.code === '23514') return { ok: false, message: '입력 형식을 확인해 주세요.' };
  return { ok: false, message: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.' };
}

/** 과정 홈 칸 만들기 (CLS-03·05·08). 순서는 맨 뒤 */
export async function createBlock(client: SupabaseClient, courseId: string, input: BlockInput): Promise<WriteResult> {
  const blocks = await listBlocks(client, courseId);
  const position = Math.min(999, blocks.reduce((max, b) => Math.max(max, b.position), 0) + 1);
  const { data, error } = await client.from('course_blocks').insert({ ...input, course_id: courseId, position }).select('id').single();
  return error ? blockWriteError(error) : { ok: true, id: data.id };
}

export async function updateBlock(client: SupabaseClient, courseId: string, id: string, input: BlockInput): Promise<WriteResult> {
  const { data, error } = await client.from('course_blocks').update(input).eq('id', id).eq('course_id', courseId).select('id');
  if (error) return blockWriteError(error);
  return data.length ? { ok: true, id } : { ok: false, message: '칸을 찾지 못했어요.' };
}

export async function deleteBlock(client: SupabaseClient, courseId: string, id: string): Promise<boolean> {
  const { data, error } = await client.from('course_blocks').delete().eq('id', id).eq('course_id', courseId).select('id');
  return !error && data.length > 0;
}

/** 칸 한 칸 위·아래로. 순서를 1부터 다시 매긴다 */
export async function moveBlock(client: SupabaseClient, courseId: string, id: string, dir: -1 | 1): Promise<boolean> {
  const blocks = await listBlocks(client, courseId);
  const order = moveInOrder(blocks.map((b) => b.id), id, dir);
  if (!order) return false;
  const results = await Promise.all(
    order.map((bid, i) => {
      const was = blocks.find((b) => b.id === bid);
      return was && was.position === i + 1 ? null : client.from('course_blocks').update({ position: i + 1 }).eq('id', bid).eq('course_id', courseId);
    }),
  );
  return results.every((r) => !r || !r.error);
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

/** 학생 정보 탭(CLS-101): 수업마다 한 장. RLS(can_manage_course)가 주인 강사 · 관리자만 읽고 쓰게 한다 */
export async function getRoster(client: SupabaseClient, courseId: string): Promise<string> {
  const { data } = await client.from('course_rosters').select('body_md').eq('course_id', courseId).maybeSingle();
  return (data as { body_md: string } | null)?.body_md ?? '';
}

export async function saveRoster(client: SupabaseClient, courseId: string, body: string): Promise<boolean> {
  const { error } = await client.from('course_rosters').upsert({ course_id: courseId, body_md: body }, { onConflict: 'course_id' });
  return !error;
}

const COURSE_COLUMNS = 'id, slug, title, description, cover_url, channel, external_url, visibility, owner_id, access_key, org, starts_on, ends_on, created_at, updated_at';

/** 강사 화면용: 주소로 내가 관리하는 과정 찾기. RLS가 공개 과정도 읽게 하므로 관리 권한은 can_manage_course로 따로 본다 */
export async function getManagedCourse(client: SupabaseClient, slug: string): Promise<Course | null> {
  const { data } = await client.from('courses').select(COURSE_COLUMNS).eq('slug', slug).maybeSingle();
  if (!data) return null;
  const { data: can } = await client.rpc('can_manage_course', { target: (data as Course).id });
  return can === true ? (data as Course) : null;
}

/** 강사가 과정 만들기. 주인(owner_id)은 DB 기본값으로 만든 사람, 채널은 실시간 수업 */
export async function createMyCourse(client: SupabaseClient, input: MyCourseInput): Promise<WriteResult> {
  const { data, error } = await client.from('courses').insert({ ...input, channel: 'live' }).select('id').single();
  if (!error) return { ok: true, id: data.id };
  if (error.code === '23505') return { ok: false, field: 'slug', message: '이미 쓰고 있는 주소예요. 다른 주소를 적어 주세요.' };
  if (error.code === '42501') return { ok: false, message: '강사 권한이 있는 계정만 수업을 만들 수 있어요.' };
  return { ok: false, message: '만들지 못했어요. 잠시 후 다시 시도해 주세요.' };
}

export async function updateMyCourse(client: SupabaseClient, id: string, input: MyCourseInput): Promise<WriteResult> {
  const { data, error } = await client.from('courses').update(input).eq('id', id).select('id');
  if (error) return error.code === '23505' ? { ok: false, field: 'slug', message: '이미 쓰고 있는 주소예요.' } : { ok: false, message: '저장하지 못했어요.' };
  return data.length ? { ok: true, id } : { ok: false, message: '수업을 찾지 못했어요.' };
}

/** 일자에 실습 새로 붙이기(CLS-12). 차시 번호는 과정 맨 뒤, 일자 안 순서도 맨 뒤 */
export async function addDayLesson(client: SupabaseClient, courseId: string, dayId: string, input: DayLessonInput): Promise<WriteResult> {
  const [{ data: all }, inDay] = await Promise.all([
    client.from('lessons').select('number').eq('course_id', courseId),
    listDayLessons(client, dayId),
  ]);
  const number = nextLessonNumber((all as { number: number }[] | null) ?? []);
  const position = inDay.reduce((max, l) => Math.max(max, l.day_position ?? 0), 0) + 1;
  const { data, error } = await client
    .from('lessons')
    .insert({ course_id: courseId, number, title: input.title, code: input.code, day_id: dayId, day_position: position })
    .select('id')
    .single();
  if (!error) return { ok: true, id: data.id };
  if (error.code === '42501') return { ok: false, message: '이 수업을 관리하는 강사만 할 수 있어요.' };
  if (error.code === '23514') return { ok: false, message: '입력 형식을 확인해 주세요.' };
  return { ok: false, message: '실습을 붙이지 못했어요. 잠시 후 다시 시도해 주세요.' };
}

/** 일자에서 실습 떼기 — 차시와 결과물은 그대로 두고 일자 연결만 끊는다 */
export async function detachDayLesson(client: SupabaseClient, lessonId: string, dayId: string): Promise<boolean> {
  const { data, error } = await client.from('lessons').update({ day_id: null, day_position: 0 }).eq('id', lessonId).eq('day_id', dayId).select('id');
  return !error && data.length > 0;
}
