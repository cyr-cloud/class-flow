'use server';
import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { loadCourse } from '@/app/courses/data';
import { dayPath, parseDate } from '@/lib/course/days';
import { daysForViewer } from '@/lib/course/dayStore';
import { makeSurveyToken, parseSurveyAnswer, surveyCookieName } from '@/lib/course/daySurvey';
import { dayGate, surveySecret } from '@/lib/course/daySurveyStore';
import { createUserClient } from '@/lib/supabase/server';

export interface SurveyState { message?: string }

/** 사후 설문 보내기 (CLS-117). 받으면 이 브라우저에 자료를 여는 표시를 남긴다. 이름 · 계정은 저장하지 않는다 */
export async function sendDaySurvey(_prev: SurveyState, form: FormData): Promise<SurveyState> {
  const f = Object.fromEntries(form);
  const parsed = parseSurveyAnswer(f);
  if (!parsed.ok) return { message: parsed.message };
  const date = parseDate(f.day);
  const data = date ? await loadCourse(String(f.slug ?? ''), f.key) : null;
  const client = await createUserClient();
  const day = data ? (await daysForViewer(client, data.course.slug, data.key)).find((d) => d.day === date) : null;
  if (!data || !day) return { message: '설문을 찾지 못했어요. 새로고침해 주세요.' };
  const secret = surveySecret();
  if (!secret) return { message: '지금은 설문을 받을 수 없어요. 강사에게 알려 주세요.' };
  const gate = await dayGate(client, { day: day.id });
  if (gate.token) return {}; // 두 번 누른 경우
  const v = parsed.value;
  const { data: id, error } = await client.rpc('submit_day_survey', { p_day: day.id, p_rating: v.rating, p_helpful: v.helpful, p_improve: v.improve, p_next: v.next_topic });
  if (error) return { message: '보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  if (!id) return { message: '지금은 이 설문을 받는 시간이 아니에요.' };
  (await cookies()).set(surveyCookieName(day.id), makeSurveyToken(secret, day.id, id as string), {
    path: '/', maxAge: 365 * 86400, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
  });
  revalidatePath(dayPath(data.course.slug, null, day.day));
  return {};
}
