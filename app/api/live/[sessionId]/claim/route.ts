import { checkAdmin } from "@/lib/auth/admin";
import { courseOwnersOf } from "@/lib/live/claimOwners";
import { mayClaim } from "@/lib/live/claimRule";
import { parentOf } from "@/lib/live/periods";
import { teacherTokenOf, validId } from "@/lib/live/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ sessionId: string }> };

/** 진행권 가져오기(CLS-76): 로그인한 관리자·과정 주인 강사에게 이 수업의 강사 열쇠를 준다. 받은 창은 브라우저에 저장하고 새로 연다 */
export async function POST(_request: Request, context: Context) {
  const { sessionId } = await context.params;
  const noStore = { "Cache-Control": "no-store" };
  if (!validId(sessionId)) return Response.json({ error: "잘못된 세션 코드입니다." }, { status: 400, headers: noStore });
  const who = await checkAdmin({ readOnly: false });
  if (who.access === "anonymous") return Response.json({ error: "로그인한 뒤에 진행권을 가져올 수 있어요." }, { status: 401, headers: noStore });
  const owners = who.access === "admin" ? [] : await courseOwnersOf(parentOf(sessionId));
  if (!mayClaim(who, owners)) return Response.json({ error: "관리자나 이 과정의 강사만 진행권을 가져올 수 있어요." }, { status: 403, headers: noStore });
  const token = await teacherTokenOf(sessionId);
  if (!token) return Response.json({ error: "열린 수업을 찾지 못했어요." }, { status: 404, headers: noStore });
  console.info("[live-claim]", sessionId, who.userId);
  return Response.json({ token }, { headers: noStore });
}
