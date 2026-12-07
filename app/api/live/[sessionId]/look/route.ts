import { currentUser } from "@/lib/supabase/server";
import { execute, validId } from "@/lib/live/server";
import { validResponder } from "@/lib/live/pseudonym";
import { spaceCharacter } from "@/lib/space/store";
import { lookKey } from "@/lib/characters/model";

// 참여 랭킹에 마을 캐릭터 얼굴을 붙인다 (2026-12-07 사용자 「마을 들어갔던 사람은 캐릭터 프사 그대로」).
// 캐릭터는 로그인한 계정에서 서버가 직접 읽는다 — 학생이 남의 캐릭터를 보낼 수 없다.
// 로그인하지 않았거나 캐릭터가 없으면 아무것도 바꾸지 않는다 (오류 아님).
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, context: Context) {
  const { sessionId } = await context.params;
  const responderId = request.headers.get("x-responder-id") ?? "";
  if (!validId(sessionId) || !validResponder(responderId)) return Response.json({ error: "요청을 확인해 주세요." }, { status: 400 });
  if (!(await currentUser())) return Response.json({ look: null });
  const me = await spaceCharacter().catch(() => null);
  if (!me) return Response.json({ look: null });
  const look = lookKey(me.char, me.costume);
  try {
    await execute(sessionId, "", { action: "look", responderId, look }, responderId, { trusted: true });
    return Response.json({ look });
  } catch {
    return Response.json({ look: null });
  }
}
