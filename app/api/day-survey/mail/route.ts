// 안내 메일을 보낼 주소를 Apps Script에 한 번만 알려 준다 (CLS-122). 서명된 답 표시가 있어야 하고, 두 번째부터는 주지 않는다
import { createClient } from '@supabase/supabase-js';
import { coursePath } from '@/lib/course/model';
import { dayPath } from '@/lib/course/days';
import { checkSurveyToken } from '@/lib/course/daySurvey';
import { surveySecret } from '@/lib/course/daySurveyStore';

export const dynamic = 'force-dynamic';
const no = (status: number) => Response.json({ ok: false }, { status, headers: { 'Cache-Control': 'no-store' } });

export async function POST(request: Request) {
  const b = await request.json().catch(() => null) as { day?: unknown; token?: unknown } | null;
  const day = typeof b?.day === 'string' ? b.day : '', token = typeof b?.token === 'string' ? b.token : '';
  if (!checkSurveyToken(surveySecret(), day, token)) return no(403);
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return no(500);
  const admin = createClient(url, surveySecret(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await admin.rpc('claim_day_survey_mail', { p_answer: token.split('.')[0] });
  if (error) { console.error('claim_day_survey_mail', error.code ?? error.message); return no(500); }
  const r = (Array.isArray(data) ? data[0] : null) as { email: string; news: boolean; day_id: string; day: string; title: string; slug: string; access_key: string | null } | null;
  if (!r || r.day_id !== day) return no(409); // 이미 보냈거나 연락처를 받지 않은 답
  // 차시 제목은 날짜(26.12.30.Wed)라서 메일에는 수업 이름을 쓴다
  const { data: course } = await admin.from('courses').select('title').eq('slug', r.slug).maybeSingle();
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://class.yuniq-coding.shop';
  const q = new URLSearchParams({ course: r.slug, day: r.day, ...(r.access_key ? { key: r.access_key } : {}), t: token });
  return Response.json({ ok: true, email: r.email, news: r.news, title: course?.title || r.title, materials: `${site}/api/day-survey?${q}`, page: site + dayPath(r.slug, r.access_key, r.day), course: site + coursePath(r.slug, r.access_key) }, { headers: { 'Cache-Control': 'no-store' } });
}
