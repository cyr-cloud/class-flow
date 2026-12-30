// 실시간 수업 참여 랭킹.
//
// 점수: 퀴즈 답 1 · 정답 +2 · 설문/워드클라우드 1 · 실습 단계 체크는 Step마다 1 · 실습 결과물은 실습마다 한 번만 3(CLS-138). 복습 화면에서 낸 것(review)은 세지 않는다.
// 이름을 적은 학생만 올린다 (이름 없는 탭은 누가 누군지 몰라 순위가 의미 없다).
// 지금 슬라이드의 퀴즈는 정답 공개 전엔 맞았는지 세지 않는다 — 점수가 오르는 걸 보고 정답을 알아챌 수 있어서.

import type { LiveState } from "../live/types.ts";
import { computeStudentStats, type StudentStat } from "./studentStats.ts";

export interface RankRow {
  rank: number;
  name: string;
  score: number;
  /** 보는 사람 자신 */
  me?: boolean;
  /** 마을 캐릭터 모습 열쇠 — 그림 주소는 화면이 /api/space/looks로 받는다 */
  look?: string;
}

export const rankScore = (s: Pick<StudentStat, "quizAnswered" | "quizCorrect" | "surveys" | "words" | "postLabs" | "steps" | "stepItems">) =>
  s.quizAnswered - s.stepItems + s.steps + s.quizCorrect * 2 + s.surveys + s.words + s.postLabs * 3;

type RankInput = Pick<LiveState, "session" | "deck" | "responses" | "posts" | "surveyResponses" | "wordResponses" | "roster">;

/** extra: 다른 섹션에서 모은 이름별 점수(CLS-137) */
export function liveRanking(state: RankInput, viewerId = "", limit = 5, extra: Record<string, number> = {}): RankRow[] {
  const { currentSlide, revealAnswer } = state.session;
  const deck = state.deck && { ...state.deck, slides: state.deck.slides.map(slide =>
    slide.slideNo === currentSlide && !revealAnswer
      ? { ...slide, items: slide.items.map(item => ({ ...item, answers: [] })) }
      : slide) };
  // CLS-91: 복습 화면에서 낸 답·결과물은 실시간 참여가 아니라 랭킹에서 뺀다
  const { students } = computeStudentStats({
    deck, responses: state.responses.filter(r => !r.review), posts: state.posts.filter(p => !p.review),
    surveyResponses: state.surveyResponses, wordResponses: state.wordResponses, roster: state.roster,
  });
  // 같은 이름의 탭 중 캐릭터가 붙은 마지막 것
  const lookOf = new Map<string, string>();
  for (const v of Object.values(state.roster ?? {}).sort((a, b) => a.at - b.at)) if (v.look && v.name?.trim()) lookOf.set(v.name.trim(), v.look);
  const myName = (viewerId && state.roster?.[viewerId]?.name?.trim()) || "";
  const total = new Map<string, number>(Object.entries(extra));
  for (const s of students) if (s.named) total.set(s.name, (total.get(s.name) ?? 0) + rankScore(s));
  const rows = [...total].map(([name, score]) => ({ name, score }))
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "ko"));
  // 동점은 같은 등수
  let rank = 0, prev = -1;
  return rows.map((r, i) => {
    if (r.score !== prev) { rank = i + 1; prev = r.score; }
    const look = lookOf.get(r.name);
    return { rank, ...r, ...(myName && r.name === myName ? { me: true } : {}), ...(look ? { look } : {}) };
  }).filter((r, i) => i < limit || r.me);
}
