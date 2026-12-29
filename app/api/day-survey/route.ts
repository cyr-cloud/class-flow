// 설문을 보낸 사람의 「내 자료 링크」 (CLS-117). 다른 기기에서 열어도 자료가 보이게 서명을 확인하고 쿠키를 준다.
import { dayPath, parseDate } from '@/lib/course/days';
import { daysForViewer } from '@/lib/course/dayStore';
import { checkSurveyToken, surveyCookieName } from '@/lib/course/daySurvey';
import { dayGate, submitDaySurvey, surveySecret } from '@/lib/course/daySurveyStore';
import { createUserClient } from '@/lib/supabase/server';
import { loadCourse } from '@/app/courses/data';

export const dynamic = 'force-dynamic';

const DAY_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

// 교안 안 설문 장에서 보낸 답 (CLS-121). 같은 사이트의 교안에서만 받는다
export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') !== 'same-origin' || !request.headers.get('content-type')?.startsWith('application/json')) return json({ ok: false, message: '교안에서 다시 보내 주세요.' }, 403);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body.day !== 'string' || !DAY_ID.test(body.day)) return json({ ok: false, message: '설문을 찾지 못했어요. 새로고침해 주세요.' }, 400);
  const sent = await submitDaySurvey(await createUserClient(), body.day, body);
  return json(sent, sent.ok ? 200 : 400);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = url.searchParams;
  // 교안의 설문 장이 «이미 보냈는지» 묻는다
  const check = q.get('check');
  if (check) return DAY_ID.test(check) ? json({ sent: !!(await dayGate(await createUserClient({ readOnly: true }), { day: check })).token }) : json({ sent: false }, 400);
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
