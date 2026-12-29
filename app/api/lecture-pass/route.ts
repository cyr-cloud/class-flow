// 움직이는 교안 통과증 주기 (CLS-59). 수업에 들어온 사람만 교안 파일을 열 수 있게 한다.
// ?to=/lectures/<교안>/파일 과 함께
//   code=<실시간 수업 코드>  — 그 수업이 이 교안을 띄우고 있으면
//   course=<과정>&day=<날짜>[&key=] — 그 일자를 볼 수 있는 사람이고 일자의 웹교안이 이 교안이면
// 12시간짜리 쿠키(그 교안 폴더에만)를 주고 원래 주소로 넘긴다.

import { lectureIndex, parseDate } from "@/lib/course/days";
import { daysForViewer } from "@/lib/course/dayStore";
import { cleanPassTarget, deckNameOf, makePass, passCookieName, PASS_TTL_MS } from "@/lib/lecture/pass";
import { canReadSessionLecture } from "@/lib/live/lectureAccess";
import { createUserClient } from "@/lib/supabase/server";
import { dayGate, type DayGate } from "@/lib/course/daySurveyStore";
import { isTeacherOf } from "@/lib/live/server";
import { isTeacherDeck, withPathPass } from "@/lib/lecture/teacherDeck";
import { loadCourse } from "@/app/courses/data";

export const dynamic = "force-dynamic";

const deny = () => new Response("수업에 들어온 사람만 교안을 볼 수 있어요. 실시간 수업 화면이나 과정 일자 페이지에서 다시 열어 주세요.", {
  status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
});

async function allowedByDay(slug: string, rawDay: string, rawKey: string | null, deck: string) {
  const date = parseDate(rawDay);
  const data = date ? await loadCourse(slug, rawKey).catch(() => null) : null;
  if (!data || !date) return null;
  const client = await createUserClient({ readOnly: true });
  const days = await daysForViewer(client, data.course.slug, data.key);
  const day = days.find((d) => d.day === date);
  const index = day ? lectureIndex(day.html_url) : null;
  return day && index && deckNameOf(index) === deck ? dayGate(client, { day: day.id }) : null;
}

const locked = (g: DayGate) => new Response(g.deck.why === "private" ? "강사가 지금은 이 교안을 공개하지 않았어요." : "이 교안은 수업 시간에 열리고, 수업이 끝난 뒤에는 설문을 보낸 분에게 열려요. 수업 페이지에서 설문을 보내 주세요.", {
  status: 403, headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
});

/** CLS-117: 수업 시간이라 열린 교안은 통과증도 수업이 끝나고 30분 뒤까지만. 그 밖에는 원래대로 12시간 */
function passTtl(gate: DayGate | null) {
  if (gate?.deck.why !== "class" || !gate.gate?.guide_to || gate.gate.live) return PASS_TTL_MS;
  return Math.max(10 * 60_000, Date.parse(gate.gate.guide_to) + 30 * 60_000 - Date.now());
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams;
  const to = cleanPassTarget(q.get("to"));
  const deck = to && deckNameOf(to);
  if (!to || !deck) return deny();
  const code = q.get("code");
  const course = q.get("course");
  // CLS-61 · 2026-12-07 사용자 「강사 권한 확인 필수」 — 토큰은 URL 대신 기존 인증 헤더로만 받는다.
  const token = request.headers.get("x-teacher-token") ?? "";
  let gate: DayGate | null = null;
  if (code) {
    if (!(await canReadSessionLecture(code, deck, token).catch(() => false))) return deny();
    // CLS-117: 끝난 수업을 「다시 보기」로 열 때도 설문 잠금을 지킨다. 그 세션의 강사는 그대로 연다
    gate = await dayGate(await createUserClient({ readOnly: true }), { code });
    if (!gate.deck.open && token && (await isTeacherOf(code, token).catch(() => false))) gate = null;
  } else {
    gate = course ? await allowedByDay(course, q.get("day") ?? "", q.get("key"), deck) : null;
    if (!gate) return deny();
  }
  if (gate && !gate.deck.open) return locked(gate);
  const ttl = passTtl(gate);
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // 강사가 올린 교안(t-…)은 격리 문서라 쿠키를 못 쓴다 — 통과증을 주소 안에 넣어 보낸다 (lib/lecture/teacherDeck.ts)
  if (isTeacherDeck(deck)) {
    if (!secret) return deny();
    return new Response(null, { status: 302, headers: { Location: withPathPass(to, makePass(secret, deck, Date.now(), ttl)), "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  }
  const headers = new Headers({ Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
  // 서명 열쇠가 없으면(로컬 개발: 교안 파일이 디스크에 있음) 쿠키 없이 넘긴다
  if (secret) {
    const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
    headers.append("Set-Cookie", `${passCookieName(deck)}=${makePass(secret, deck, Date.now(), ttl)}; Path=/lectures/${deck}/; Max-Age=${Math.floor(ttl / 1000)}; HttpOnly; SameSite=Lax${secure}`);
  }
  return new Response(null, { status: 302, headers });
}
