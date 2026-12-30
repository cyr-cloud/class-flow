import { currentUser, createUserClient } from "@/lib/supabase/server";
import { readPublicState, readSession, validId } from "@/lib/live/server";
import { isPeriod, periodNumber } from "@/lib/live/periods";
import { validResponder } from "@/lib/live/pseudonym";
import { periodRef, rewardRef, signReward, type RewardAsk } from "@/lib/live/reward";

// 실시간 수업 발자국 받기 (CLS-45). 로그인한 학생만, 정답 공개 뒤 맞힌 퀴즈 · 올린 실습 결과마다 한 번.
// 받지 못하는 경우(로그인 안 함 · 정식 수업이 아님 · 이미 받음)는 오류가 아니라 paid 0으로 돌려준다.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ sessionId: string }> };

export async function POST(request: Request, context: Context) {
  const { sessionId } = await context.params;
  const responderId = request.headers.get("x-responder-id") ?? "";
  if (!validId(sessionId) || isPeriod(sessionId) || !validResponder(responderId)) return Response.json({ error: "요청을 확인해 주세요." }, { status: 400 });
  let ask: RewardAsk;
  try {
    const body = await request.json();
    ask = body?.kind === "lab" ? { kind: "lab", slideNo: Number(body.slideNo) } : { kind: "quiz", itemId: String(body?.itemId ?? "") };
  } catch {
    return Response.json({ error: "요청을 확인해 주세요." }, { status: 400 });
  }
  const secret = process.env.CLASS_REWARD_SECRET;
  if (!secret || secret.length < 32) return Response.json({ paid: 0, reason: "off" });
  const user = await currentUser();
  if (!user) return Response.json({ paid: 0, reason: "login" });
  const state = await readSession(sessionId, true);
  const found = state && rewardRef(state, responderId, ask);
  const now = found ? await readPublicState(sessionId, "", responderId) : null;
  const ref = found && periodRef(found, now && typeof now === "object" ? periodNumber(now.session.periodId ?? "") : 0);
  if (!ref) return Response.json({ paid: 0, reason: "not_yet" });
  try {
    const { data, error } = await (await createUserClient()).rpc("claim_class_reward", {
      p_session: sessionId, p_ref: ref, p_sig: signReward(secret, user.id, sessionId, ref),
    });
    if (error) return Response.json({ paid: 0, reason: "error" });
    return Response.json({ paid: Number(data?.paid) || 0, reason: data?.reason ?? null });
  } catch {
    return Response.json({ paid: 0, reason: "error" });
  }
}
