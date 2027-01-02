import { sessionUserId } from '@/lib/auth/sessionUser';
import { authConfig } from '@/lib/auth/config';
import { gradeArrange, gradeBank, gradeFill, gradeFix, gradePick, gradeSteps, revealBank, revealSteps } from '@/lib/practice/bank';
import { awardBank, revealBankAward } from '@/lib/practice/bankAward';
import { noteMistake } from '@/lib/practice/mistakes';
import { isBankId } from '@/lib/practice/tree';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 배움 오솔길 문제은행(PRAC-08) 채점·정답 보기. 로그인 회원만. 채점은 여기(TS)서 하고, 맞히면(고르기는 틀려도) DB 함수가
// 다시 채점해 발자국과 계정 진도를 남긴다(PRAC-11, lib/practice/bankAward.ts). 결과의 fp가 발자국(함수가 없으면 null).
// choose { problem, pick } — 객관식 채점 · reveal { problem } — 정답·해설 보기
// 과정 복습(PRAC-10): pick { problem, picks:number[] } · fill { problem, answers:string[] }
// 줄 찾기(PRAC-42)도 pick · 순서 놓기·짝맞추기: arrange { problem, answer:number[] }
// 코드 고치기(PRAC-48): fix { problem, answer:{ output } } — 브라우저에서 돌린 출력 채점, reveal { problem } — 정답 코드와 해설
// 3단계(PRAC-09): submit { problem, stage, answer } — 채점 · reveal { problem, stage } — 그 단계 정답
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  if (!(await sessionUserId())) return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });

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
    if (!r) return Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
    // 오답 노트와 발자국은 서로 기다릴 까닭이 없어 함께 부른다(PRAC-33)
    const [, fp] = await Promise.all([
      noteMistake(body.problem, stage, r.correct ? 'right' : 'wrong'),
      r.correct ? awardBank(body.problem, stage, stage === 1 ? body.answer : { output: (body.answer as { output: string }).output }) : null,
    ]);
    return Response.json({ result: { ...r, fp } }, { headers });
  }
  if (body.do === 'fix') {
    const r = gradeFix(body.problem, body.answer);
    if (!r) return Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
    // 단계가 하나라 1단계로 적는다. DB 정답 키는 1단계 output(scripts/sync-practice-keys.mjs)
    const [, fp] = await Promise.all([
      noteMistake(body.problem, 1, r.correct ? 'right' : 'wrong'),
      r.correct ? awardBank(body.problem, 1, { output: (body.answer as { output: string }).output }) : null,
    ]);
    return Response.json({ result: { ...r, fp } }, { headers });
  }
  if (body.do === 'reveal' && isStage) {
    const r = revealSteps(body.problem, stage);
    if (r) await Promise.all([revealBankAward(body.problem, stage), noteMistake(body.problem, stage, 'reveal')]);
    return r ? Response.json({ reveal: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  if (body.do === 'reveal') {
    const r = revealBank(body.problem);
    if (r) await Promise.all([revealBankAward(body.problem, 1), noteMistake(body.problem, 1, 'reveal')]);
    return r ? Response.json({ reveal: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  if (body.do === 'pick' || body.do === 'fill') {
    const r = body.do === 'pick' ? gradePick(body.problem, body.picks) : gradeFill(body.problem, body.answers);
    if (!r) return Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
    // 고르기는 틀린 것도 DB에 남겨야 「처음 한 번에 맞혔을 때만」을 지킬 수 있다. 오답 노트와 함께 부른다(PRAC-33)
    const [, fp] = await Promise.all([
      noteMistake(body.problem, 1, r.correct ? 'right' : 'wrong'),
      r.correct || body.do === 'pick' ? awardBank(body.problem, 1, body.do === 'pick' ? body.picks : body.answers) : null,
    ]);
    return Response.json({ result: { ...r, fp: r.correct ? fp : null } }, { headers });
  }
  if (body.do === 'arrange') {
    const r = gradeArrange(body.problem, body.answer);
    if (!r) return Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
    // DB 키는 빈칸(fill)과 같은 모양: 자리마다 번호 글자 하나(scripts/sync-practice-keys.mjs)
    const [, fp] = await Promise.all([
      noteMistake(body.problem, 1, r.correct ? 'right' : 'wrong'),
      r.correct ? awardBank(body.problem, 1, (body.answer as number[]).map(String)) : null,
    ]);
    return Response.json({ result: { ...r, fp } }, { headers });
  }
  if (body.do === 'choose' && Number.isInteger(body.pick)) {
    const r = gradeBank(body.problem, body.pick as number);
    if (r) await noteMistake(body.problem, 1, r.correct ? 'right' : 'wrong');
    return r ? Response.json({ result: r }, { headers }) : Response.json({ message: '찾을 수 없는 문제예요.' }, { status: 404 });
  }
  return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
}
