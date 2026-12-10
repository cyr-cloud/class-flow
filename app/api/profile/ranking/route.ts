import { currentUser } from '@/lib/supabase/server';
import { setRankingHidden } from '@/lib/ranking/store';

export const dynamic = 'force-dynamic';

// 레벨 랭킹에서 내 이름 숨기기 (GAME-144). body: { hidden: boolean }
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const expected = new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin;
  if (!origin || origin !== expected) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!(await currentUser())) return Response.json({ message: '로그인해 주세요.' }, { status: 401 });
  let hidden: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 100) return Response.json({ message: '요청이 너무 큽니다.' }, { status: 413 });
    hidden = (JSON.parse(raw) as { hidden?: unknown })?.hidden;
  } catch {
    return Response.json({ message: '입력을 확인해주세요.' }, { status: 400 });
  }
  if (typeof hidden !== 'boolean') return Response.json({ message: '입력을 확인해주세요.' }, { status: 400 });
  return (await setRankingHidden(hidden))
    ? Response.json({ hidden })
    : Response.json({ message: '바꾸지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
}
