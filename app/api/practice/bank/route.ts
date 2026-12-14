import { checkAdmin } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { gradeBank, gradeFill, gradePick, gradeSteps, revealBank, revealSteps } from '@/lib/practice/bank';
import { isBankId } from '@/lib/practice/tree';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 빈칸 놀이터 문제은행(PRAC-08) 채점·정답 보기. 로그인 회원만. 진도는 브라우저에 둔다(DB 변경 없음).
// choose { problem, pick } — 객관식 채점 · reveal { problem } — 정답·해설 보기
// 과정 복습(PRAC-10): pick { problem, picks:number[] } · fill { problem, answers:string[] }
// 3단계(PRAC-09): submit { problem, stage, answer } — 채점 · reveal { problem, stage } — 그 단계 정답
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkAdmin();
  if (me.access === 'anonymous') return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });

  let body: Record<string, unknown> | null = null;
  try {
    const raw = await request.text();
    body = raw.length < 24000 ? JSON.parse(raw) : null;
  } catch { /* 아래에서 막는다 */ }
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!body || !isBankId(body.problem)) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const stage = body.stage;
  const isStage = stage === 1 || stage === 2 || stage === 3;
  if (body.do === 'submit' && isStage) {
    const r = gradeSteps(body.problem, stage, body.answer);
    return r ? Response.json({ result: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  if (body.do === 'reveal' && isStage) {
    const r = revealSteps(body.problem, stage);
    return r ? Response.json({ reveal: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  if (body.do === 'reveal') {
    const r = revealBank(body.problem);
    return r ? Response.json({ reveal: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  if (body.do === 'pick' || body.do === 'fill') {
    const r = body.do === 'pick' ? gradePick(body.problem, body.picks) : gradeFill(body.problem, body.answers);
    return r ? Response.json({ result: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  if (body.do === 'choose' && Number.isInteger(body.pick)) {
    const r = gradeBank(body.problem, body.pick as number);
    return r ? Response.json({ result: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
}
