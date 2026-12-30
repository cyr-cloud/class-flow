import 'server-only';
import { cookies } from 'next/headers';
import { after } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { askSurveyMail } from './daySurveyMail';
import { checkSurveyToken, gateView, makeSurveyToken, parseSurveyAnswer, surveyCookieName, type GateView, type SurveyGate } from './daySurvey';

export const surveySecret = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

export interface DayGate extends GateView { gate: SurveyGate | null; token: string | null; surveySoon: boolean; locks: (lessonNumber: number) => boolean }

/** 설문 답을 저장하고 이 브라우저에 자료를 여는 표시를 남긴다. 자료 페이지(CLS-117)와 교안 안 설문 장(CLS-121)이 같이 쓴다 */
export async function submitDaySurvey(client: SupabaseClient, dayId: string, fields: Record<string, unknown>): Promise<{ ok: boolean; message?: string }> {
  const secret = surveySecret();
  if (!secret) return { ok: false, message: '지금은 설문을 받을 수 없어요. 강사에게 알려 주세요.' };
  const { gate, token } = await dayGate(client, { day: dayId });
  if (token) return { ok: true }; // 두 번 누른 경우
  const parsed = parseSurveyAnswer(fields, !!gate?.ask_contact);
  if (!parsed.ok) return { ok: false, message: parsed.message };
  const v = parsed.value;
  const { data: id, error } = await client.rpc('submit_day_survey', { p_day: dayId, p_rating: v.rating, p_helpful: v.helpful, p_improve: v.improve, p_next: v.next_topic, p_email: v.email, p_news: v.news, p_tool_rating: v.tool_rating, p_wish: v.wish });
  if (error) return { ok: false, message: '보내지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.' };
  if (!id) return { ok: false, message: '지금은 이 설문을 받는 시간이 아니에요.' };
  const mine = makeSurveyToken(secret, dayId, id as string);
  if (v.email) after(() => askSurveyMail(dayId, mine)); // 답은 이미 저장됐다. 메일은 응답을 보낸 뒤에
  (await cookies()).set(surveyCookieName(dayId), mine, {
    path: '/', maxAge: 365 * 86400, httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
  });
  return { ok: true };
}

/** 이 사람에게 차시 자료를 보여 줄지. 설문을 켜지 않은 차시와 시간표를 못 읽은 경우는 예전처럼 연다(다른 수업까지 막히지 않게) */
export async function dayGate(client: SupabaseClient, by: { day: string } | { code: string }): Promise<DayGate> {
  const { data, error } = await client.rpc('day_survey_gate', 'day' in by ? { p_day: by.day } : { p_code: by.code });
  if (error) console.error('day_survey_gate', error.code ?? error.message);
  const gate = (Array.isArray(data) ? data[0] : null) as SurveyGate | null ?? null;
  let token: string | null = null;
  let manager = false;
  if (gate) {
    const value = (await cookies()).get(surveyCookieName(gate.day_id))?.value;
    token = checkSurveyToken(surveySecret(), gate.day_id, value) ? value! : null;
    if (!token) manager = (await client.rpc('can_manage_course', { target: gate.course_id })).data === true;
  }
  const view = gateView(gate, { done: !!token, manager });
  const surveySoon = !!gate?.enabled && !!gate.survey_from && Date.parse(gate.survey_from) > Date.now();
  return { ...view, gate, token, surveySoon, locks: (n) => !view.guide.open && !gate!.open_lessons.includes(n) };
}
