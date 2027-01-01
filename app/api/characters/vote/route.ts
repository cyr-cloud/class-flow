import { checkGame } from '@/lib/auth/game';
import { gameMessage } from '@/lib/auth/gameState';
import { authConfig } from '@/lib/auth/config';
import { createUserClient } from '@/lib/supabase/server';
import { characterFiles } from '@/lib/characters/files';
import { HIDDEN_IDS, imagePath, openCollections } from '@/lib/characters/model';

type Board = { owned: number[]; top: { id: number }[] } & Record<string, unknown>;
/** 마을 팝업처럼 캐릭터 목록이 없는 화면을 위해 이름·그림을 붙인다. 아직 안 연 컬렉션 캐릭터는 빼서 「비밀 캐릭터」로 보이게 한다 */
async function withNames(found: Board) {
  // 공개 전 컬렉션(관리자가 미리 가진 것)은 투표 후보에서 뺀다. 이름과 그림이 없어 「115번」과 알로 보였다(2027-01-01 「이 알은 뭐야?」)
  const board = Array.isArray(found?.owned) ? { ...found, owned: found.owned.filter((id) => !HIDDEN_IDS.includes(id)) } : found;
  const files = await characterFiles();
  if (!files || !Array.isArray(board?.owned)) return board;
  const open = new Set(openCollections(files.roster, board.owned));
  const want = new Set([...board.owned, ...(board.top ?? []).map((t) => t.id)]);
  const names = Object.fromEntries(files.roster.filter((c) => want.has(c.id) && (board.owned.includes(c.id) || open.has(c.col)))
    .map((c) => [c.id, { name: c.name, job: c.job, image: files.url.get(imagePath(c.id)) }]));
  return { ...board, names };
}

export const dynamic = 'force-dynamic';

// 다음 달 신상 의상 인기투표(GAME-110, DB 202612070011). 매달 1~15일, 내가 가진 캐릭터에 3표, 1~3위 의상을 다음 달 1일에 판다.
// {} 읽기 · { id, on } 표 주기/빼기. 기간·보유·3표 제한은 DB 함수가 지킨다.
export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(process.env.NEXT_PUBLIC_SITE_URL || request.url).origin) return Response.json({ message: '사이트에서 다시 시도해주세요.' }, { status: 403 });
  if (!authConfig()) return Response.json({ message: '준비 중입니다.' }, { status: 503 });
  const me = await checkGame({ readOnly: false });
  if (me.access === 'anonymous') return Response.json({ message: '로그인이 필요해요.' }, { status: 401 });
  if (!me.open || !me.userId) return Response.json({ message: gameMessage(me.state) }, { status: 403 });
  let body: Record<string, unknown> | null = null;
  try { const raw = await request.text(); body = raw.length < 200 ? JSON.parse(raw) : null; } catch { /* 아래에서 막는다 */ }
  if (!body || typeof body !== 'object') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
  const headers = { 'Cache-Control': 'private, no-store' };
  const client = await createUserClient();
  if ('id' in body) {
    if (!Number.isInteger(body.id) || (body.id as number) < 1 || (body.id as number) > 200 || (HIDDEN_IDS.includes(body.id as number) && body.on === true) || typeof body.on !== 'boolean') return Response.json({ message: '잘못된 요청입니다.' }, { status: 400 });
    const { data, error } = await client.rpc('cast_costume_vote', { p_id: body.id, p_on: body.on });
    if (error) return Response.json({ message: error.code === 'P0001' ? error.message : '투표하지 못했어요. 잠시 뒤 다시 해 주세요.' }, { status: error.code === 'P0001' ? 409 : 503 });
    return Response.json({ board: await withNames(data as Board) }, { headers });
  }
  const { data, error } = await client.rpc('costume_vote_board');
  return error ? Response.json({ message: '투표판을 불러오지 못했어요.' }, { status: 503 }) : Response.json({ board: await withNames(data as Board) }, { headers });
}
