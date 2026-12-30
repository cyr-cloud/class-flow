// 그날 수업에 참여한 학생 (CLS-139). 뽑기 명단은 랭킹 점수가 있는 이름, 발자국은 참여한 탭 식별자로 정한다.
// 복습 화면에서 낸 것과 강사 예시는 참여로 세지 않는다. 채팅만 한 학생도 점수가 없어 빠진다.
import { liveRanking } from "../lecture/ranking.ts";
import type { LiveState } from "./types.ts";

type State = Parameters<typeof liveRanking>[0];
export interface Participant { name: string; score: number }

/** 섹션을 쓰는 수업은 모든 섹션의 점수를 더한다 */
export function participantNames(states: State[]): Participant[] {
  const sum = new Map<string, number>();
  for (const s of states)
    for (const r of liveRanking({ ...s, session: { ...s.session, revealAnswer: true } }, "", Infinity)) sum.set(r.name, (sum.get(r.name) ?? 0) + r.score);
  return [...sum].map(([name, score]) => ({ name, score })).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "ko"));
}

/** 랭킹 top등까지(동점은 같이). top이 없으면 모두 */
export function topOf<T extends Participant>(people: T[], top: number | null): T[] {
  return top ? people.filter((p) => people.filter((q) => q.score > p.score).length < top) : people;
}

/** 이 이름들로 참여한 탭만. 이름은 랭킹과 같이 채팅 이름이 먼저, 없으면 마지막 결과물의 이름 */
export function idsNamed(states: Pick<LiveState, "posts" | "roster">[], ids: Set<string>, names: Set<string>): Set<string> {
  return new Set([...ids].filter((id) => states.some((s) => {
    const name = s.roster?.[id]?.name?.trim() || [...(s.posts ?? [])].reverse().find((p) => p.ownerId === id && p.authorName.trim())?.authorName.trim();
    return !!name && names.has(name);
  })));
}

export function participantIds(states: Pick<LiveState, "responses" | "posts" | "surveyResponses" | "wordResponses">[]): Set<string> {
  const ids = states.flatMap((s) => [
    ...s.responses.filter((r) => !r.review).map((r) => r.responderId),
    ...(s.posts ?? []).filter((p) => !p.review).map((p) => p.ownerId),
    ...(s.surveyResponses ?? []).map((r) => r.responderId),
    ...(s.wordResponses ?? []).map((r) => r.responderId),
  ]);
  return new Set(ids.filter((id) => id !== "seed" && !id.startsWith("demo_")));
}

/** 계정에 저장된 참여 기록(class_joins) 가운데 실제로 참여한 탭이 있는 계정만. 계정마다 참여한 탭 하나 */
export function payable(joins: { user_id: string; responder_ids: string[] | null }[], ids: Set<string>, except: string | null = null) {
  const used = new Set<string>();
  return joins.flatMap((j) => {
    const responder = j.user_id === except ? undefined : (j.responder_ids ?? []).find((r) => ids.has(r) && !used.has(r));
    if (!responder) return [];
    used.add(responder);
    return [{ user: j.user_id, responder }];
  });
}
