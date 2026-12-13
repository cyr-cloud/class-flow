import { checkAdmin } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { isLibraryId } from '@/lib/practice/categories';
import { gradeLibrary, revealLibrary } from '@/lib/practice/library';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 문제 풀이 탭(PRAC-01) 자료실 문제 채점 · 정답 보기. 로그인 회원만.
// submit { problem, stage, answer } — 1단계 answer는 빈칸 글자 배열, 2·3단계는 { output }(브라우저에서 돌린 출력)
// reveal { problem, stage }. 정답은 이 route만 알고, 진도는 저장하지 않는다(브라우저가 기억). 훈련장 문제는 /api/space/train.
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
    body = raw.length < 8192 ? JSON.parse(raw) : null;
  } catch { /* 아래에서 막는다 */ }
  const problem = body?.problem, stage = body?.stage, answer = body?.answer;
  if (!body || !isLibraryId(problem) || (stage !== 1 && stage !== 2 && stage !== 3) || (body.do !== 'submit' && body.do !== 'reveal')) {
    return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  }
  const headers = { 'Cache-Control': 'private, no-store' };

  if (body.do === 'reveal') {
    const r = revealLibrary(problem, stage);
    return r ? Response.json({ reveal: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  const blanks = Array.isArray(answer) && answer.length <= 8 && answer.every((a) => typeof a === 'string' && a.length <= 200);
  const output = !!answer && typeof answer === 'object' && !Array.isArray(answer) && typeof (answer as { output?: unknown }).output === 'string' && (answer as { output: string }).output.length <= 4000;
  if (stage === 1 ? !blanks : !output) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const r = gradeLibrary(problem, stage, stage === 1 ? (answer as string[]) : { output: (answer as { output: string }).output });
  return r ? Response.json({ result: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
}
