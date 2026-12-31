import { createHmac, timingSafeEqual } from "node:crypto";
import { AIR_KINDS, airTrack, type AirKind } from "@/lib/live/air";
import { isTeacherOf, readPublicState, validId } from "@/lib/live/server";
import { midOk, rtc, rtcReady, sdpOk, turnOk, type Track } from "@/lib/space/rtcServer";

// 강의 방송(CLS-144). 보내기는 그 수업의 강사만, 받기는 지금 방송 중인 것만. 받는 쪽은 강사의 중계 연결을 스스로 적을 수 없다.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const no = (message: string, status = 400) => Response.json({ message }, { status });
const isKind = (k: unknown): k is AirKind => AIR_KINDS.includes(k as AirKind);

export async function POST(request: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params, secret = process.env.CHAT_TOKEN_SECRET, origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) return no("이 화면에서는 쓸 수 없어요.", 403);
  if (!validId(sessionId)) return no("수업 코드를 확인해 주세요.");
  if (!rtcReady() || !secret) return no("방송을 준비하고 있어요.", 503);
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return no("요청을 읽지 못했어요."); }
  if (!b || typeof b !== "object") return no("요청을 읽지 못했어요.");
  // 중계 연결에 수업과 역할을 묶어 서명한다. 학생이 받은 연결로 방송을 보낼 수 없다
  const sign = (role: string, s: string) => { const d = `${role}.${s}`; return `${d}.${createHmac("sha256", secret).update(`air:${sessionId}:${d}`).digest("base64url")}`; };
  const mine = (role: string) => {
    const [r, s, sig, extra] = typeof b.session === "string" ? b.session.split(".") : [];
    if (r !== role || !s || !sig || extra !== undefined) return null;
    const a = Buffer.from(sign(role, s)), c = Buffer.from(b.session as string);
    return a.length === c.length && timingSafeEqual(a, c) ? s : null;
  };
  try {
    const role = b.role === "teacher" ? "teacher" : "student";
    // 끄는 것과 이어 받기는 서명으로 충분하다. 새로 만들거나 보내고 받을 때만 수업을 읽는다
    if (role === "teacher" && (b.do === "new" || b.do === "push") && !(await isTeacherOf(sessionId, request.headers.get("x-teacher-token") ?? ""))) return no("이 수업을 연 강사 화면에서만 방송할 수 있어요.", 403);
    const air = role === "student" && (b.do === "new" || b.do === "pull") ? await readPublicState(sessionId, "", "").then((s) => (s && typeof s === "object" ? s.session.air ?? null : null)) : null;
    if (role === "student" && (b.do === "new" || b.do === "pull") && !air) return no("지금은 방송하고 있지 않아요.", 409);
    if (b.do === "new") { const id = String((await rtc("sessions/new", "POST")).sessionId); return Response.json({ session: sign(role, id), id: role === "teacher" ? id : undefined }); }
    const session = mine(role);
    if (!session) return no("방송에 다시 이어 주세요.", 403);
    if (b.do === "push" && role === "teacher") {
      const tracks = Array.isArray(b.tracks) ? b.tracks as { mid: unknown; kind: unknown; n: unknown }[] : [];
      if (!sdpOk(b.sdp) || !tracks.length || tracks.length > 4 || !tracks.every((x) => isKind(x?.kind) && turnOk(x.n) && midOk(x.mid))) return no("보내지 못했어요.");
      const j = await rtc(`sessions/${session}/tracks/new`, "POST", { sessionDescription: { type: "offer", sdp: b.sdp }, tracks: tracks.map((x) => ({ location: "local", mid: x.mid, trackName: airTrack(x.kind as AirKind, x.n as number) })) });
      if (((j.tracks ?? []) as Track[]).some((x) => x.errorCode)) throw Error("보내기");
      return Response.json({ sdp: (j.sessionDescription as { sdp: string }).sdp });
    }
    if (b.do === "pull" && air) {
      const want = (Array.isArray(b.want) ? b.want : []) as { kind: unknown; n: unknown }[];
      // 그사이 꺼진 것은 mid 없이 돌려주고, 화면이 새 상태에 맞춰 다시 부탁한다
      const live = want.map((x) => isKind(x?.kind) && turnOk(x.n) && air[x.kind] === x.n ? airTrack(x.kind, x.n) : null), ask = live.filter((x) => x !== null);
      if (!want.length || want.length > 8) return no("받지 못했어요.");
      if (!ask.length) return Response.json({ mids: want.map(() => null), sdp: null });
      const j = await rtc(`sessions/${session}/tracks/new`, "POST", { tracks: ask.map((trackName) => ({ location: "remote", sessionId: air.push, trackName })) }), got = (j.tracks ?? []) as Track[];
      return Response.json({ mids: live.map((name) => { const g = name && got.find((k) => k.trackName === name); return g && !g.errorCode ? g.mid ?? null : null; }), sdp: (j.sessionDescription as { sdp?: string } | undefined)?.sdp ?? null });
    }
    if (b.do === "answer") {
      if (!sdpOk(b.sdp)) return no("잇지 못했어요.");
      await rtc(`sessions/${session}/renegotiate`, "PUT", { sessionDescription: { type: "answer", sdp: b.sdp } });
      return Response.json({ ok: true });
    }
    if (b.do === "close") {
      const mids = Array.isArray(b.mids) ? b.mids.filter(midOk).slice(0, 20) : [];
      if (mids.length) await rtc(`sessions/${session}/tracks/close`, "PUT", { tracks: mids.map((mid) => ({ mid })), force: true });
      return Response.json({ ok: true });
    }
    return no("알 수 없는 요청이에요.");
  } catch (e) {
    if (e instanceof Error && e.message === "닫힌 연결") return no("연결을 새로 이어요.", 410);
    console.error("강의 방송", e instanceof Error ? e.message : "");
    return no("방송을 잇지 못했어요. 잠시 뒤에 다시 해 주세요.", 502);
  }
}
