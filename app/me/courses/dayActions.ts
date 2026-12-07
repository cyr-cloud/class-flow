'use server';
// 일자 추가·고치기·지우기, 일자 실습 붙이기, 강사 메모, 과정 홈 칸 (CLS-03·05·08·10·12·18). 강사 여부는 여기서, 과정 주인 여부는 DB RLS가 본다.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { canTeach, NOTE_MAX, parseBlockInput, parseDate, parseDayInput, parseDayLessonInput } from '@/lib/course/days';
import { addDayLesson, createBlock, createDay, deleteBlock, deleteDay, detachDayLesson, getManagedCourse, moveBlock, saveNote, updateBlock, updateDay } from '@/lib/course/dayStore';
import { SLUG_PATTERN } from '@/lib/course/model';
import { createUserClient } from '@/lib/supabase/server';

export interface DayFormState {
  message?: string;
  errors?: Record<string, string>;
  saved?: boolean;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fields(form: FormData, max = 4000): Record<string, string> {
  const f: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (typeof v === 'string' && v.length <= max) f[k] = v;
  return f;
}

/** 강사인지 보고, 주소(slug)로 내가 관리하는 과정을 찾는다. 아니면 멈춘다 */
async function managedCourse(slug: string) {
  const check = await checkAdmin({ readOnly: false });
  if (!check.userId || !canTeach(check.roles)) throw new Error('강사 계정만 할 수 있어요.');
  if (!SLUG_PATTERN.test(slug)) throw new Error('과정을 찾지 못했어요.');
  const client = await createUserClient();
  const course = await getManagedCourse(client, slug);
  if (!course) throw new Error('이 과정을 관리하는 강사만 할 수 있어요.');
  return { client, course };
}

function refresh(slug: string, day?: string) {
  revalidatePath('/me');
  revalidatePath(`/me/courses/${slug}`);
  revalidatePath(`/courses/${slug}`);
  if (day) {
    revalidatePath(`/me/courses/${slug}/d/${day}`);
    revalidatePath(`/courses/${slug}/d/${day}`);
  }
}

/** 과정 페이지의 「일자 추가」: 날짜(+주제)만 받아 만들고 일자 편집 화면으로 */
export async function addDay(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form);
  const parsed = parseDayInput({ day: f.day, summary: f.summary, kind: f.kind });
  if (!parsed.ok) return { errors: parsed.errors, message: '입력을 확인해 주세요.' };
  const { client, course } = await managedCourse(f.slug ?? '');
  const result = await createDay(client, course.id, parsed.value);
  if (!result.ok) return { message: result.message, errors: result.field ? { [result.field]: result.message } : undefined };
  refresh(course.slug, parsed.value.day);
  redirect(`/me/courses/${course.slug}/d/${parsed.value.day}`);
}

/** 일자 편집 저장. 날짜를 바꾸면 새 주소로 옮긴다 */
export async function saveDay(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form);
  const id = f.id && UUID.test(f.id) ? f.id : null;
  if (!id) return { message: '일자를 찾지 못했어요.' };
  const parsed = parseDayInput({ ...f, visible: f.visible === 'on' });
  if (!parsed.ok) return { errors: parsed.errors, message: '입력을 확인해 주세요.' };
  const { client, course } = await managedCourse(f.slug ?? '');
  const result = await updateDay(client, id, parsed.value);
  if (!result.ok) return { message: result.message, errors: result.field ? { [result.field]: result.message } : undefined };
  const before = parseDate(f.before) ?? undefined;
  refresh(course.slug, before);
  refresh(course.slug, parsed.value.day);
  if (before && before !== parsed.value.day) redirect(`/me/courses/${course.slug}/d/${parsed.value.day}`);
  return { saved: true, message: '저장했어요.' };
}

/** 일자 지우기 — 붙은 실습(차시)과 결과물은 남고 일자 연결만 풀린다(DB on delete set null) */
export async function removeDay(form: FormData): Promise<void> {
  const f = fields(form);
  const id = f.id && UUID.test(f.id) ? f.id : null;
  const { client, course } = await managedCourse(f.slug ?? '');
  if (id) await deleteDay(client, id);
  refresh(course.slug, parseDate(f.day) ?? undefined);
  redirect(`/me/courses/${course.slug}`);
}

/** 일자에 실습 새로 붙이기 (CLS-12) */
export async function addLessonToDay(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form);
  const dayId = f.day_id && UUID.test(f.day_id) ? f.day_id : null;
  if (!dayId) return { message: '일자를 찾지 못했어요.' };
  const parsed = parseDayLessonInput(f);
  if (!parsed.ok) return { errors: parsed.errors, message: '입력을 확인해 주세요.' };
  const { client, course } = await managedCourse(f.slug ?? '');
  const result = await addDayLesson(client, course.id, dayId, parsed.value);
  if (!result.ok) return { message: result.message };
  refresh(course.slug, parseDate(f.day) ?? undefined);
  return { saved: true, message: `「${parsed.value.title}」을 붙였어요.` };
}

export async function detachLessonFromDay(form: FormData): Promise<void> {
  const f = fields(form);
  const { client, course } = await managedCourse(f.slug ?? '');
  if (f.lesson_id && UUID.test(f.lesson_id) && f.day_id && UUID.test(f.day_id)) await detachDayLesson(client, f.lesson_id, f.day_id);
  refresh(course.slug, parseDate(f.day) ?? undefined);
}

/** 강사 메모 — 학생에게는 보이지 않는다 (CLS-18의 일자 메모) */
export async function saveDayNote(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form, NOTE_MAX + 100);
  const body = (f.body ?? '').replace(/\r\n/g, '\n');
  if ([...body].length > NOTE_MAX) return { message: `메모는 ${NOTE_MAX.toLocaleString()}자까지 적을 수 있어요.` };
  const dayId = f.day_id && UUID.test(f.day_id) ? f.day_id : null;
  const { client, course } = await managedCourse(f.slug ?? '');
  const ok = await saveNote(client, course.id, dayId, body);
  if (!ok) return { message: '메모를 저장하지 못했어요.' };
  refresh(course.slug, parseDate(f.day) ?? undefined);
  return { saved: true, message: '메모를 저장했어요.' };
}

/** 과정 홈 칸 새로 만들기 (CLS-03·05·08). 만든 칸은 바로 펼쳐서 고칠 수 있게 #block-id로 */
export async function addBlock(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form, 9000);
  const parsed = parseBlockInput({ ...f, visible: true });
  if (!parsed.ok) return { errors: parsed.errors, message: '입력을 확인해 주세요.' };
  const { client, course } = await managedCourse(f.slug ?? '');
  const result = await createBlock(client, course.id, parsed.value);
  if (!result.ok) return { message: result.message };
  refresh(course.slug);
  redirect(`/me/courses/${course.slug}?block=${result.id}#block-${result.id}`);
}

export async function saveBlock(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form, 9000);
  const id = f.id && UUID.test(f.id) ? f.id : null;
  if (!id) return { message: '칸을 찾지 못했어요.' };
  const parsed = parseBlockInput({ ...f, visible: f.visible === 'on' });
  if (!parsed.ok) return { errors: parsed.errors, message: '입력을 확인해 주세요.' };
  const { client, course } = await managedCourse(f.slug ?? '');
  const result = await updateBlock(client, course.id, id, parsed.value);
  if (!result.ok) return { message: result.message };
  refresh(course.slug);
  return { saved: true, message: '저장했어요.' };
}

export async function removeBlock(form: FormData): Promise<void> {
  const f = fields(form);
  const { client, course } = await managedCourse(f.slug ?? '');
  if (f.id && UUID.test(f.id)) await deleteBlock(client, course.id, f.id);
  refresh(course.slug);
}

export async function moveBlockAction(form: FormData): Promise<void> {
  const f = fields(form);
  const { client, course } = await managedCourse(f.slug ?? '');
  if (f.id && UUID.test(f.id) && (f.dir === 'up' || f.dir === 'down')) await moveBlock(client, course.id, f.id, f.dir === 'up' ? -1 : 1);
  refresh(course.slug);
}
