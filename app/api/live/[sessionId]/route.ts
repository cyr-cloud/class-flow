import { canTeach } from "@/lib/course/days";
import { after } from "next/server";
import { checkAdmin } from "@/lib/auth/admin";
import { markOpen, shouldMark } from "@/lib/live/village";
import { bellUrl } from "@/lib/live/bell";
import { execute, isTeacherOf, readPublicState, readSession, validId } from "@/lib/live/server";
import { isPeriod } from "@/lib/live/periods";
import { validResponder } from "@/lib/live/pseudonym";
import type { LiveCommand } from "@/lib/live/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ sessionId: string }> };
/** 보는 사람 본인의 식별자 — 이 값과 같은 것만 가명 없이 내려간다 */
function viewerOf(request: Request) {
  const id = request.headers.get("x-responder-id") ?? "";
  return validResponder(id) ? id : "";
}
/** 로그인한 강사·관리자가 강의 화면을 열어 두었다고 적는다 (GAME-42). 응답을 늦추지 않고, 실패해도 수업은 그대로 */
function noteOpen(sessionId: string, token: string) {
  // 교시 준비 화면은 마을의 「지금 하는 강의」에 올리지 않는다(CLS-137)
  if (isPeriod(sessionId)) return;
  if (!token || !shouldMark(sessionId, token)) return;
  after(async () => {
    try {
      if (!(await isTeacherOf(sessionId, token))) return;
      const { roles } = await checkAdmin();
      if (roles.includes("admin") || roles.includes("instructor")) await markOpen(sessionId);
    } catch (e) { console.error("[village]", e); }
  });
}
export async function GET(request: Request, context: Context) {
  const { sessionId } = await context.params;
  const query = new URL(request.url).searchParams;
  const want = Number(query.get("want")) || 0;
  const have = query.has("rev") ? Number(query.get("rev")) : undefined;
  const state = await readPublicState(sessionId, request.headers.get("x-teacher-token") ?? "", viewerOf(request), want, Number.isSafeInteger(have) ? have : undefined);
  if (state === null) return Response.json({ error: "강사님이 수업을 준비 중이에요. 코드를 확인해 주세요." }, { status: 404 });
  noteOpen(sessionId, request.headers.get("x-teacher-token") ?? "");
  const bell = bellUrl();
  const headers = { "Cache-Control": "no-store", ...(bell ? { "x-live-bell": bell } : {}) };
  // 이미 가진 것과 같으면 내용을 보내지 않는다(번호만 돌아온 경우)
  if (typeof state === "number") return new Response(null, { status: 204, headers });
  return Response.json(state, { headers });
}
export async function POST(request: Request, context: Context) {
  const { sessionId } = await context.params;
  if (!validId(sessionId)) return Response.json({ error: "잘못된 세션 코드입니다." }, { status: 400 });
  try {
    const command = await request.json() as LiveCommand;
    // 새 실시간 수업은 승인된 강사만 연다(CLS-68). 이미 열린 수업의 강사·학생 명령은 그대로
    const token = request.headers.get("x-teacher-token") ?? "";
    if (token && !(await readSession(sessionId, true)) && !canTeach((await checkAdmin()).roles))
      return Response.json({ error: "새 수업은 승인된 강사만 열 수 있어요. 마이페이지에서 강사 신청을 해 주세요." }, { status: 403 });
    return Response.json(await execute(sessionId, request.headers.get("x-teacher-token") ?? "", command, viewerOf(request)));
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "요청을 처리하지 못했어요." }, { status: 400 });
  }
}
