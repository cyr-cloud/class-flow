'use server';
// 차시 추가·고치기·지우기, 차시 실습 붙이기, 강사 메모, 수업 홈 칸 (CLS-03·05·08·10·12·18). 강사 여부는 여기서, 수업 주인 여부는 DB RLS가 본다.
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { checkAdmin } from '@/lib/auth/admin';
import { randomBytes } from 'node:crypto';
import { canTeach, cleanLiveCode, liveWebDeck, newLiveCode, NOTE_MAX, ROSTER_MAX, parseBlockInput, parseDate, parseDayInput, parseDayLessonInput } from '@/lib/course/days';
import { addDayLesson, createBlock, createDay, deleteBlock, deleteDay, detachDayLesson, endDayLiveCode, getDay, getManagedCourse, setDayLiveCode, moveBlock, saveNote, saveRoster, updateBlock, updateDay } from '@/lib/course/dayStore';
import { SLUG_PATTERN } from '@/lib/course/model';
import { giveDayReward } from '@/lib/live/dayReward';
import { parseSurveySetting } from '@/lib/course/daySurvey';
import { createUserClient } from '@/lib/supabase/server';
import { createClient } from '@supabase/supabase-js';

/** 실시간 수업 코드 칸만 쓰는 서버 열쇠 클라이언트 (SEC-02 ①). managedCourse로 권한을 확인한 뒤에만 쓴다 */
function liveCodeWriter() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('실시간 수업을 열 수 없어요. 서버 설정을 확인해 주세요.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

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

/** 강사인지 보고, 주소(slug)로 내가 관리하는 수업을 찾는다. 아니면 멈춘다 */
async function managedCourse(slug: string) {
  const check = await checkAdmin({ readOnly: false });
  if (!check.userId || !canTeach(check.roles)) throw new Error('강사 계정만 할 수 있어요.');
  if (!SLUG_PATTERN.test(slug)) throw new Error('수업을 찾지 못했어요.');
  const client = await createUserClient();
  const course = await getManagedCourse(client, slug);
  if (!course) throw new Error('이 수업을 관리하는 강사만 할 수 있어요.');
  return { client, course, userId: check.userId };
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

/** 수업 페이지의 「차시 추가」: 날짜(+주제)만 받아 만들고 차시 편집 화면으로 */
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

/** 사후 설문과 자료 잠금 설정 (CLS-117). 시간은 한국 시간으로 받는다 */
export async function saveDaySurvey(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form);
  const date = parseDate(f.day);
  const parsed = parseSurveySetting(f);
  if (!parsed.ok) return { message: parsed.message };
  const { client, course } = await managedCourse(f.slug ?? '');
  const day = date ? await getDay(client, course.id, date) : null;
  if (!day) return { message: '차시를 찾지 못했어요.' };
  // 설문을 새로 켜면 자료를 잠근다(안 그러면 설문을 켜도 모두에게 열려 있다). 설문 없이 시간만 저장하면 공개 상태를 바꾸지 않는다
  const { data: was } = await client.from('class_day_surveys').select('enabled').eq('day_id', day.id).maybeSingle();
  const open = parsed.value.enabled && !was?.enabled ? { deck_open: false, guide_open: false } : was ? {} : { deck_open: true, guide_open: true };
  const { error } = await client.from('class_day_surveys').upsert({ day_id: day.id, ...parsed.value, ...open }, { onConflict: 'day_id' });
  if (error) return { message: '저장하지 못했어요. 잠시 후 다시 시도해 주세요.' };
  refresh(course.slug, day.day);
  return { saved: true, message: parsed.value.enabled ? '저장했어요. 학생 화면에 바로 적용돼요.' : '저장했어요. 설문은 받지 않아요. 자료 공개는 위 버튼으로 정해요.' };
}

/** 교안 · 가이드 공개 버튼 (CLS-118). 줄이 없는 차시는 둘 다 공개라, 처음 누를 때 나머지는 공개로 만든다 */
export async function toggleDayOpen(form: FormData): Promise<void> {
  const f = fields(form);
  const date = parseDate(f.day);
  const column = f.part === 'deck' ? 'deck_open' : f.part === 'guide' ? 'guide_open' : null;
  if (!date || !column) return;
  const { client, course } = await managedCourse(f.slug ?? '');
  const day = await getDay(client, course.id, date);
  if (!day) return;
  const on = f.on === '1';
  const { data, error } = await client.from('class_day_surveys').update({ [column]: on }).eq('day_id', day.id).select('day_id');
  if (error) throw new Error('공개 설정을 바꾸지 못했어요. 잠시 후 다시 눌러 주세요.');
  if (!data.length) {
    const { error: failed } = await client.from('class_day_surveys').insert({ day_id: day.id, enabled: false, deck_open: true, guide_open: true, [column]: on });
    if (failed) throw new Error('공개 설정을 바꾸지 못했어요. 잠시 후 다시 눌러 주세요.');
  }
  refresh(course.slug, day.day);
}

/** 차시 편집 저장. 날짜를 바꾸면 새 주소로 옮긴다 */
export async function saveDay(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form);
  const id = f.id && UUID.test(f.id) ? f.id : null;
  if (!id) return { message: '차시를 찾지 못했어요.' };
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

/** 차시 지우기 — 붙은 실습과 결과물은 남고 차시 연결만 풀린다(DB on delete set null) */
export async function removeDay(form: FormData): Promise<void> {
  const f = fields(form);
  const id = f.id && UUID.test(f.id) ? f.id : null;
  const { client, course } = await managedCourse(f.slug ?? '');
  if (id) await deleteDay(client, id);
  refresh(course.slug, parseDate(f.day) ?? undefined);
  redirect(`/me/courses/${course.slug}`);
}

/** 차시에 실습 새로 붙이기 (CLS-12) */
export async function addLessonToDay(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form);
  const dayId = f.day_id && UUID.test(f.day_id) ? f.day_id : null;
  if (!dayId) return { message: '차시를 찾지 못했어요.' };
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

/** 강사 메모 — 학생에게는 보이지 않는다 (CLS-18의 차시 메모) */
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

/** 학생 정보 탭 (CLS-101) — 학생 화면에는 나오지 않는다 */
export async function saveCourseRoster(_prev: DayFormState, form: FormData): Promise<DayFormState> {
  const f = fields(form, ROSTER_MAX + 100);
  const body = (f.body ?? '').replace(/\r\n/g, '\n');
  if ([...body].length > ROSTER_MAX) return { message: `학생 정보는 ${ROSTER_MAX.toLocaleString()}자까지 적을 수 있어요.` };
  const { client, course } = await managedCourse(f.slug ?? '');
  const ok = await saveRoster(client, course.id, body);
  if (!ok) return { message: '학생 정보를 저장하지 못했어요.' };
  refresh(course.slug);
  return { saved: true, message: '학생 정보를 저장했어요.' };
}

/** 수업 홈 칸 새로 만들기 (CLS-03·05·08). 만든 칸은 바로 펼쳐서 고칠 수 있게 #block-id로 */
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

/**
 * 「실시간 수업 시작」(CLS-42): 이 차시에 실시간 수업 코드를 붙이고 강사 화면으로 간다.
 * 이미 코드가 있으면 그 수업으로 다시 들어간다. 공유 링크로 들어온 학생은 이 코드로 강사 화면을 따라간다.
 */
export async function startDayLive(form: FormData): Promise<void> {
  const f = fields(form);
  const date = parseDate(f.day);
  const { client, course } = await managedCourse(f.slug ?? '');
  const day = date ? await getDay(client, course.id, date) : null;
  if (!day) throw new Error('차시를 찾지 못했어요.');
  let code = cleanLiveCode(day.live_code);
  if (!code) {
    code = newLiveCode((n) => randomBytes(n));
    if (!(await setDayLiveCode(liveCodeWriter(), course.id, day.id, code))) throw new Error('실시간 수업을 열지 못했어요. 잠시 후 다시 시도해 주세요.');
    refresh(course.slug, day.day);
  }
  // 차시 웹교안이 이 사이트의 움직이는 교안이면 강사 화면이 열리자마자 슬라이드 자리에 붙인다(CLS-44)
  const web = liveWebDeck(day.html_url);
  redirect(`/teacher/${code}${web ? `?web=${encodeURIComponent(web)}` : ''}`);
}

/** 「실시간 수업 끝내기」: 학생 화면에서 「실시간 수업 들어가기」가 사라진다. 다음에 시작하면 새 코드 */
export async function endDayLive(form: FormData): Promise<void> {
  const f = fields(form);
  const id = f.id && UUID.test(f.id) ? f.id : null;
  const { course } = await managedCourse(f.slug ?? '');
  if (id) await endDayLiveCode(liveCodeWriter(), course.id, id);
  refresh(course.slug, parseDate(f.day) ?? undefined);
}

/** 수업이 끝난 뒤 참여 보상으로 발자국 주기 (CLS-139). 차시마다 한 번 */
export async function giveReward(_prev: { message?: string }, form: FormData): Promise<{ message?: string }> {
  const f = fields(form);
  try {
    const { client, course, userId } = await managedCourse(f.slug ?? '');
    const date = parseDate(f.day), day = date && await getDay(client, course.id, date);
    if (!day) return { message: '차시를 찾지 못했어요.' };
    await giveDayReward(day.id, Number(f.amount), f.top ? Number(f.top) : null, userId);
    refresh(course.slug, day.day);
    return {};
  } catch (error) {
    return { message: error instanceof Error ? error.message : '보상을 주지 못했어요.' };
  }
}
