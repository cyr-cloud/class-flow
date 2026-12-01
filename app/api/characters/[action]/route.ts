import { adminApiGuard } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { openEgg, openLetter, resetMyCharacters, wearCostume } from '@/lib/characters/store';

export const dynamic = 'force-dynamic';

// 알 열기 (GAME-29). 공개 전이라 관리자만. 추첨과 "계정당 한 번"은 DB 함수가 지킨다.
// letter: 유코 강사의 쪽지 열기 · wear: 크리스마스 의상 갈아입기 { id, on }
// signup: 가입 첫 알 · test: 관리자 확인용 알 · reset: 관리자 본인 기록 처음으로
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== 'signup' && action !== 'test' && action !== 'reset' && action !== 'letter' && action !== 'wear') return Response.json({ message: '찾을 수 없는 요청입니다.' }, { status: 404 });
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '로그인 서비스를 준비 중입니다.' }, { status: 503 });
  const blocked = await adminApiGuard();
  if (blocked) return blocked;
  try {
    if (action === 'reset') {
      await resetMyCharacters();
      return Response.json({ message: '처음으로 되돌렸어요.' });
    }
    if (action === 'letter') return Response.json(await openLetter(), { headers: { 'Cache-Control': 'private, no-store' } });
    if (action === 'wear') {
      const raw = await request.text();
      const body = raw.length < 200 ? JSON.parse(raw) : null;
      if (!Number.isInteger(body?.id) || body.id < 1 || body.id > 100 || typeof body.on !== 'boolean') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
      const done = await wearCostume(body.id, body.on);
      return Response.json({ message: done ? '갈아입었어요.' : '받은 의상이 아니에요.' }, { status: done ? 200 : 404 });
    }
    const result = await openEgg(action);
    if (!result) return Response.json({ message: '모든 캐릭터를 모았어요.' }, { status: 409 });
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    console.error('[egg]', e);
    const what = action === 'letter' ? '쪽지를 열지 못했어요' : action === 'wear' ? '갈아입지 못했어요' : action === 'reset' ? '되돌리지 못했어요' : '알을 열지 못했어요';
    return Response.json({ message: `${what}. 잠시 뒤 다시 눌러 주세요.` }, { status: 503 });
  }
}
