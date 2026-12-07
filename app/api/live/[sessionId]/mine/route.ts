import { readMine, validId } from "@/lib/live/server";
import { cleanMineIds } from "@/lib/live/mine";
import { limitPerHour, rejectCrossSite } from "@/lib/rateLimit";

// 학생 「내 강의실」(CLS-43) — 이 브라우저가 기억하는 내 탭 식별자로 그 수업에서 내가 한 것만 받아 간다.
// 식별자는 무작위 128비트라 알아낼 수 없다. 그래도 한꺼번에 많이 두드리지 못하게 IP당 횟수를 막는다.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, context: Context) {
  const cross = rejectCrossSite(request);
  if (cross) return cross;
  const limited = await limitPerHour(request, "live-mine", "LIVE_MINE_PER_HOUR", 600);
  if (limited) return limited;
  const { sessionId } = await context.params;
  const body = await request.json().catch(() => null) as { ids?: unknown } | null;
  const ids = cleanMineIds(body?.ids);
  if (!validId(sessionId) || ids.length === 0) return Response.json({ error: "요청을 확인해 주세요." }, { status: 400 });
  const mine = await readMine(sessionId, ids);
  if (!mine) return Response.json({ error: "수업을 찾지 못했어요. 보관 기간(1년)이 지났거나 강사님이 지웠을 수 있어요." }, { status: 404 });
  return Response.json(mine, { headers: { "Cache-Control": "no-store" } });
}
