'use server';
import { revalidatePath } from 'next/cache';
import { loadCourse } from '@/app/courses/data';
import { dayPath, parseDate } from '@/lib/course/days';
import { daysForViewer } from '@/lib/course/dayStore';
import { submitDaySurvey } from '@/lib/course/daySurveyStore';
import { createUserClient } from '@/lib/supabase/server';

export interface SurveyState { message?: string }

/** 사후 설문 보내기 (CLS-117). 받으면 이 브라우저에 자료를 여는 표시를 남긴다. 이름 · 계정은 저장하지 않는다 */
export async function sendDaySurvey(_prev: SurveyState, form: FormData): Promise<SurveyState> {
  const f = Object.fromEntries(form);
  const date = parseDate(f.day);
  const data = date ? await loadCourse(String(f.slug ?? ''), f.key) : null;
  const client = await createUserClient();
  const day = data ? (await daysForViewer(client, data.course.slug, data.key)).find((d) => d.day === date) : null;
  if (!data || !day) return { message: '설문을 찾지 못했어요. 새로고침해 주세요.' };
  const sent = await submitDaySurvey(client, day.id, f);
  if (!sent.ok) return { message: sent.message };
  revalidatePath(dayPath(data.course.slug, null, day.day));
  return {};
}
