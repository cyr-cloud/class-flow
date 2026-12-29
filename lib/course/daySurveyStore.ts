import 'server-only';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import { checkSurveyToken, gateView, surveyCookieName, type GateView, type SurveyGate } from './daySurvey';

export const surveySecret = () => process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

export interface DayGate extends GateView { gate: SurveyGate | null; token: string | null; surveySoon: boolean; locks: (lessonNumber: number) => boolean }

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
