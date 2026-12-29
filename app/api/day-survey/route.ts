// 설문을 보낸 사람의 「내 자료 링크」 (CLS-117). 다른 기기에서 열어도 자료가 보이게 서명을 확인하고 쿠키를 준다.
import { dayPath, parseDate } from '@/lib/course/days';
import { daysForViewer } from '@/lib/course/dayStore';
import { checkSurveyToken, surveyCookieName } from '@/lib/course/daySurvey';
import { surveySecret } from '@/lib/course/daySurveyStore';
import { createUserClient } from '@/lib/supabase/server';
import { loadCourse } from '@/app/courses/data';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams;
  const date = parseDate(q.get('day'));
  const data = date ? await loadCourse(q.get('course') ?? '', q.get('key')) : null;
  const day = data ? (await daysForViewer(await createUserClient({ readOnly: true }), data.course.slug, data.key)).find((d) => d.day === date) : null;
  if (!data || !day) return new Response('자료를 찾지 못했어요. 링크를 끝까지 복사했는지 확인해 주세요.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  const headers = new Headers({ Location: dayPath(data.course.slug, data.key, day.day), 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Robots-Tag': 'noindex' });
  const token = q.get('t');
  // 서명이 틀리면 표시 없이 차시로만 보낸다 — 거기서 설문을 보내면 된다
  if (checkSurveyToken(surveySecret(), day.id, token)) {
    headers.append('Set-Cookie', `${surveyCookieName(day.id)}=${token}; Path=/; Max-Age=${365 * 86400}; HttpOnly; SameSite=Lax${url.protocol === 'https:' ? '; Secure' : ''}`);
  }
  return new Response(null, { status: 302, headers });
}
