import { createClient } from '@supabase/supabase-js';
import { checkGame } from '@/lib/auth/game';
import { authConfig } from '@/lib/auth/config';
import { createUserClient } from '@/lib/supabase/server';
import { openDrawToken, readDrawWord, signDrawWord } from '@/lib/space/drawToken';

export const dynamic = 'force-dynamic';

// 그림으로 말해요(GAME-253).
// { do: 'words', ticket }: 그리는 사람이 마을 서버 표로 제시어 두 개를 받는다(DB draw_words_pick_full). 정답은 DB에만 있다.
// { do: 'reward', ticket }: 1~3등이 마을 서버 표로 발자국을 받는다(DB draw_reward, service_role 전용, 하루 3판까지).
export async function POST(req: Request) {
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkGame();
  if (!me.open || !me.userId) return Response.json({ message: '아직 쓸 수 없어요.' }, { status: 403 });
  const secret = process.env.CHAT_TOKEN_SECRET;
  if (!secret || secret.length < 32) return Response.json({ message: '마을 연결을 준비 중이에요.' }, { status: 503 });
  const body = await req.json().catch(() => null) as { do?: unknown; ticket?: unknown } | null;
  const headers = { 'Cache-Control': 'private, no-store' };
  if (body?.do === 'words') {
    const t = openDrawToken(secret, 'drawpick', body.ticket, me.userId);
    if (!t?.round) return Response.json({ message: '지금은 그릴 차례가 아니에요.' }, { status: 403 });
    const { data, error } = await (await createUserClient()).rpc('draw_words_pick_full');
    if (error || !Array.isArray(data) || !data.length) return Response.json({ message: '제시어를 가져오지 못했어요.' }, { status: 503 });
    const words = (data as unknown[]).flatMap((w) => readDrawWord(w) ?? []).slice(0, 2);
    return Response.json({ words: words.map((w) => ({ ...w, sig: signDrawWord(secret, t.game, t.round!, w) })) }, { headers });
  }
  if (body?.do === 'reward') {
    const t = openDrawToken(secret, 'drawrank', body.ticket, me.userId);
    if (!t?.rank) return Response.json({ message: '순위를 확인하지 못했어요.' }, { status: 403 });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return Response.json({ message: '지금은 보상을 줄 수 없어요.' }, { status: 503 });
    const admin = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await admin.rpc('draw_reward', { p_user: me.userId, p_game: t.game, p_rank: t.rank });
    if (error || !data) return Response.json({ message: '보상을 주지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: 503 });
    return Response.json({ reward: data }, { headers });
  }
  return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
}
