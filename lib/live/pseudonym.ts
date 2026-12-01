// 참여자 식별자 가리기.
//
// 학생 식별자(responderId/ownerId)는 «내 글·내 답»임을 증명하는 유일한 열쇠라서, 남에게 보이면
// 그대로 흉내 내어 글을 지우거나 답을 바꿀 수 있다. 그래서 밖으로 나가는 상태에는 수업마다 다른 가명만 싣는다.
// - 본인에게는 본인 식별자를 그대로 돌려준다 → 화면의 «내 것» 비교 코드는 바뀌지 않는다.
// - 학생에게는 자리(퀴즈·결과물·설문…)마다 다른 가명 → 이름 있는 결과물과 익명 설문을 이어 볼 수 없다.
// - 강사에게는 수업 전체에서 하나의 가명 → 학생별 집계가 그대로 된다.
// 열쇠는 이미 저장돼 있는 강사 토큰에서 만든다 — 진행 중인 수업도 옮길 것 없이 그대로 동작한다.

import { createHmac } from "node:crypto";
import { SEED_OWNER } from "./sample";
import type { LiveState } from "./types";

const PREFIX = "anon_";
const LESSON = "lesson";
const CACHE_MAX = 20000;
const cache = new Map<string, string>();

export function pseudonym(secret: string, scope: string, id: string): string {
  // 강사 예시는 비밀이 아니고, 이미 가명이면 다시 가리지 않는다
  if (id === SEED_OWNER || id.startsWith(PREFIX)) return id;
  const cacheKey = `${secret}\n${scope}\n${id}`;
  let value = cache.get(cacheKey);
  if (!value) {
    value = PREFIX + createHmac("sha256", `classflow:responder:${secret}`).update(`${scope}\n${id}`).digest("base64url").slice(0, 16);
    if (cache.size >= CACHE_MAX) cache.clear();
    cache.set(cacheKey, value);
  }
  return value;
}

export function validResponder(id: unknown): id is string {
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(id);
}

/** 학생이 쓸 수 없는 식별자 — 가명, 강사 예시, 샘플 수업의 예시 학생 */
export function reservedResponder(id: string) {
  return id === SEED_OWNER || id.startsWith(PREFIX) || id.startsWith("demo_");
}

/** 학생 일지의 key(`id:식별자`)도 식별자를 담고 있다 */
export function maskJournalKey(secret: string, key: string) {
  return key.startsWith("id:") ? `id:${pseudonym(secret, LESSON, key.slice(3))}` : key;
}

type Identified = Pick<LiveState, "responses" | "posts" | "surveyResponses" | "wordResponses" | "reactions" | "roster" | "studentReport">;

/** 식별자가 든 칸만 가려서 새로 만든다. 저장된 상태는 바꾸지 않는다 */
export function hideIds(state: Identified, secret: string, teacher: boolean, viewerId = ""): Identified {
  const mask = (scope: string, id: string) =>
    teacher ? pseudonym(secret, LESSON, id) : id === viewerId ? id : pseudonym(secret, scope, id);
  return {
    responses: state.responses.map(r => ({ ...r, responderId: mask("quiz", r.responderId) })),
    posts: (state.posts ?? []).map(p => ({ ...p, ownerId: mask("post", p.ownerId),
      // 강사도 자기 좋아요는 알아봐야 다시 눌러 뗄 수 있다
      ...(p.likes ? { likes: p.likes.map(l => (l === viewerId ? l : mask(`like:${p.id}`, l))) } : {}) })),
    surveyResponses: (state.surveyResponses ?? []).map(r => ({ ...r, responderId: mask(`survey:${r.slideId}`, r.responderId) })),
    wordResponses: (state.wordResponses ?? []).map(r => ({ ...r, responderId: mask(`word:${r.slideId}`, r.responderId) })),
    reactions: (state.reactions ?? []).map(r => ({ ...r, senderId: mask("react", r.senderId) })),
    roster: Object.fromEntries(Object.entries(state.roster ?? {}).map(([id, v]) => [mask("roster", id), v])),
    studentReport: state.studentReport
      ? { ...state.studentReport, journals: state.studentReport.journals.map(j => ({ ...j, key: maskJournalKey(secret, j.key) })) }
      : null,
  };
}
