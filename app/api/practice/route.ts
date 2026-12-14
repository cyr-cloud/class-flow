import { practiceTrainAction } from '@/lib/practice/train';
import { checkAdmin } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { isLibraryId, isTrainId } from '@/lib/practice/categories';
import { gradeLibrary, revealLibrary } from '@/lib/practice/library';
import { awardBank, revealBankAward } from '@/lib/practice/bankAward';
import { noteMistake } from '@/lib/practice/mistakes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 문제 풀이 탭(PRAC-04) 훈련장·자료실 문제 채점과 정답 보기. 로그인 회원만.
// submit { problem, stage, answer } — 1단계 answer는 빈칸 글자 배열, 2·3단계는 { output }(브라우저에서 돌린 출력)
// reveal { problem, stage }. 자료실 진도는 브라우저에, 훈련장 진도는 회원용 DB 함수로 저장한다.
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
  if (!body || (!isLibraryId(problem) && !isTrainId(problem)) || (stage !== 1 && stage !== 2 && stage !== 3) || (body.do !== 'submit' && body.do !== 'reveal')) {
    return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  }
  const headers = { 'Cache-Control': 'private, no-store' };

  if (body.do === 'reveal') {
    if (isTrainId(problem)) {
      const r = await practiceTrainAction('reveal', problem, stage);
      if (!('error' in r)) await noteMistake(problem, stage, 'reveal');
      return 'error' in r ? Response.json({ message: r.error }, { status: 400, headers }) : Response.json({ reveal: r }, { headers });
    }
    const r = revealLibrary(problem, stage);
    if (r) await Promise.all([revealBankAward(problem, stage), noteMistake(problem, stage, 'reveal')]); // 자료실 문제도 발자국은 DB가 기록(PRAC-11)
    return r ? Response.json({ reveal: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  const blanks = Array.isArray(answer) && answer.length <= 8 && answer.every((a) => typeof a === 'string' && a.length <= 200);
  const output = !!answer && typeof answer === 'object' && !Array.isArray(answer) && typeof (answer as { output?: unknown }).output === 'string' && (answer as { output: string }).output.length <= 4000;
  if (stage === 1 ? !blanks : !output) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  if (isTrainId(problem)) {
    const r = await practiceTrainAction('submit', problem, stage, stage === 1 ? answer as string[] : { output: (answer as { output: string }).output });
    if (!('error' in r) && 'correct' in r) await noteMistake(problem, stage, r.correct ? 'right' : 'wrong');
    return 'error' in r ? Response.json({ message: r.error }, { status: 400, headers }) : Response.json({ result: r }, { headers });
  }
  const r = gradeLibrary(problem, stage, stage === 1 ? (answer as string[]) : { output: (answer as { output: string }).output });
  if (!r) return Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  await noteMistake(problem, stage, r.correct ? 'right' : 'wrong');
  const fp = r.correct ? await awardBank(problem, stage, stage === 1 ? answer : { output: (answer as { output: string }).output }) : null;
  return Response.json({ result: { ...r, fp } }, { headers });
}
