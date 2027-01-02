// 레크레이션 진행 API (CLS-148). 학생은 로그인 없이 코드로 들어온다. 강사 명령은 연 사람만 가진 열쇠(x-play-host)로 확인한다
import { rejectCrossSite } from '@/lib/rateLimit';
import { CODE_RE } from '@/lib/play/model';
import { answerPlay, hostCommand, hostView, joinPlay, studentView, teamPlay, type Done, type HostCommand } from '@/lib/play/store';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'no-store' };
const SECRET = /^[A-Za-z0-9_-]{20,64}$/;
const fail = (message: string, status: number) => Response.json({ message }, { status, headers });
const answer = (r: Done) => (r.ok ? Response.json({ ok: true }, { headers }) : fail(r.message, r.status ?? 400));

export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  if (!CODE_RE.test(code)) return fail('코드를 확인해 주세요.', 404);
  const host = request.headers.get('x-play-host');
  if (host !== null && !SECRET.test(host)) return fail('진행할 수 없어요.', 403);
  const me = request.headers.get('x-play-me');
  const view = host ? await hostView(code, host) : await studentView(code, me && SECRET.test(me) ? me : undefined);
  return view ? Response.json(view, { headers }) : fail(host ? '진행 권한이 바뀌었어요. 차시 화면에서 다시 열어 주세요.' : '끝났거나 없는 레크레이션이에요.', host ? 403 : 404);
}

export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const bad = rejectCrossSite(request);
  if (bad) return bad;
  const code = (await params).code.toUpperCase();
  if (!CODE_RE.test(code)) return fail('코드를 확인해 주세요.', 404);
  const raw = await request.text();
  if (raw.length > 2000) return fail('너무 길어요.', 413);
  let body: Record<string, unknown>;
  try { body = JSON.parse(raw) as Record<string, unknown>; } catch { return fail('읽지 못했어요.', 400); }
  if (!body || typeof body !== 'object') return fail('읽지 못했어요.', 400);
  const host = request.headers.get('x-play-host');
  if (host !== null) return SECRET.test(host) ? answer(await hostCommand(code, host, body as unknown as HostCommand)) : fail('진행할 수 없어요.', 403);
  const me = request.headers.get('x-play-me') ?? '';
  if (!SECRET.test(me)) return fail('다시 들어와 주세요.', 401);
  if (body.do === 'join') return answer(await joinPlay(code, me, body.name));
  if (body.do === 'answer') return answer(await answerPlay(code, me, body.round, body));
  return answer(await teamPlay(code, me, body));
}
