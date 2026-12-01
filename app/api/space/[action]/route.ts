import { checkAdmin } from '@/lib/auth/admin';
import { authConfig } from '@/lib/auth/config';
import { readHoldings } from '@/lib/characters/store';
import { readLooks, spaceTicket, wornCostume } from '@/lib/space/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// 같이 공부하기 마을 (GAME-31). 공개 전이라 관리자만(LEGAL-12).
// join: 입장권 { character } · looks: 다른 사람 모습 그림 { keys }
export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== 'join' && action !== 'looks') return Response.json({ message: '찾을 수 없는 요청입니다.' }, { status: 404 });
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) {
    return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  }
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkAdmin({ readOnly: false });
  if (me.access === 'anonymous') return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
  if (me.access !== 'admin' || !me.userId) return Response.json({ message: '아직 준비 중이에요.' }, { status: 403 });

  let body: Record<string, unknown> | null = null;
  try {
    const raw = await request.text();
    body = raw.length < 4096 ? JSON.parse(raw) : null;
  } catch { /* 아래에서 막는다 */ }
  if (!body || typeof body !== 'object') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const headers = { 'Cache-Control': 'private, no-store' };

  if (action === 'looks') {
    const keys = Array.isArray(body.keys) ? body.keys : [];
    if (keys.length > 120 || !keys.every((k) => typeof k === 'string' && /^([1-9]\d?|100)x?$/.test(k))) return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    return Response.json({ looks: await readLooks(keys as string[]) }, { headers });
  }

  const secret = process.env.CHAT_TOKEN_SECRET, url = process.env.CHAT_SERVER_URL;
  if (!secret || secret.length < 32 || !url) return Response.json({ message: '마을 연결을 준비 중이에요.' }, { status: 503 });
  const char = body.character;
  if (typeof char !== 'number' || !Number.isInteger(char) || char < 1 || char > 100) return Response.json({ message: '캐릭터를 골라 주세요.' }, { status: 400 });
  // 관리자는 100명 모두, 그 밖에는 모은 캐릭터만
  const admin = me.access === 'admin';
  if (!admin && !(await readHoldings())?.owned.includes(char)) return Response.json({ message: '모은 캐릭터만 고를 수 있어요.' }, { status: 403 });
  if (!me.nickname) return Response.json({ message: '닉네임을 먼저 정해 주세요.' }, { status: 409 });
  const ticket = spaceTicket(secret, { userId: me.userId, name: me.nickname, char, costume: await wornCostume(char), admin });
  return Response.json({ ticket, url }, { headers });
}
