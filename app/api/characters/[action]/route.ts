import { adminApiGuard } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { openEgg, resetMyCharacters } from '@/lib/characters/store';

export const dynamic = 'force-dynamic';

// 알 열기 (GAME-29). 공개 전이라 관리자만. 추첨과 "계정당 한 번"은 DB 함수가 지킨다.
// signup: 가입 첫 알 · test: 관리자 확인용 알 · reset: 관리자 본인 기록 처음으로
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== 'signup' && action !== 'test' && action !== 'reset') return Response.json({ message: '찾을 수 없는 요청입니다.' }, { status: 404 });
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
    const result = await openEgg(action);
    if (!result) return Response.json({ message: '모든 캐릭터를 모았어요.' }, { status: 409 });
    return Response.json(result, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch (e) {
    console.error('[egg]', e);
    return Response.json({ message: '알을 열지 못했어요. 잠시 뒤 다시 눌러 주세요.' }, { status: 503 });
  }
}
