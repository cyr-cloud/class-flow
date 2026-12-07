// 학생 「내 강의실」(CLS-43, 2026-12-07) — 한 수업에서 "내가 한 것"만 추린다.
//
// 학생은 로그인 없이 탭 식별자(responderId)로 응답·결과물을 남긴다. 그 식별자는 이 브라우저의
// classflow:joined(lib/live/joined.ts)에만 있고, 마이페이지가 그 목록을 보내 내 기록만 받아 간다.
// 다른 학생의 응답·이름은 절대 넣지 않는다. 정답은 내가 이미 답한 문항에 한해 맞았는지만 알려 준다.

import type { DeckSlide, LabPost, QuizResponse } from "../types";
import type { SessionState } from "../sync/types";

export const MAX_MINE_IDS = 20;

export interface MineInput {
  session: Pick<SessionState, "title" | "pdfName" | "pdfKey" | "totalSlides" | "webDeck" | "updatedAt">;
  deck: { slides: (Pick<DeckSlide, "slideNo" | "title" | "items"> & Partial<Pick<DeckSlide, "labNo" | "kind">>)[] } | null;
  responses: QuizResponse[];
  posts: LabPost[];
}

/** 이 수업이 붙은 과정·차시(CLS-63). 주소가 null이면 이름만 보여 준다 */
export interface ClassPlace {
  courseSlug: string;
  courseTitle: string;
  courseHref: string | null;
  day: string; // YYYY-MM-DD
  dayTitle: string;
  dayHref: string | null;
}

export interface MineSummary {
  title: string;
  totalSlides: number;
  updatedAt: number;
  /** 교안 PDF 주소(있을 때만). 움직이는 교안은 폴더의 lecture.pdf — 실제로 있는지는 화면이 확인한다 */
  pdfUrl: string | null;
  quiz: { total: number; answered: number; correct: number };
  /** 실습(실습 번호 기준) 몇 개 중 몇 개에 결과물을 올렸는지 */
  labs: { total: number; posted: number };
  /** 실습 가이드 진행 체크(CLS-58)에서 마지막으로 누른 상태 */
  progress: { slideNo: number; question: string; state: string }[];
  posts: { id: string; slideNo: number; slideTitle: string; description: string; imageUrl: string | null; createdAt: number }[];
  /** 결과물 게시판(CLS-64): 수업의 실습 장과 올라온 결과물 수(모든 학생 합계, 이름은 없음) */
  boards: { slideNo: number; labNo: number | null; title: string; count: number }[];
  /** 과정·차시 — 라우트가 채운다 */
  place?: ClassPlace | null;
}

const sameSet = (a: number[], b: number[]) => a.length === b.length && [...a].sort().every((v, i) => v === [...b].sort()[i]);

export function cleanMineIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((r): r is string => typeof r === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(r)))].slice(0, MAX_MINE_IDS);
}

export function pdfUrlOf(session: MineInput["session"]): string | null {
  const deckUrl = session.webDeck?.url;
  if (deckUrl && deckUrl.startsWith("/lectures/")) return `${deckUrl.endsWith("/") ? deckUrl : deckUrl + "/"}lecture.pdf`;
  const key = session.pdfKey;
  if (key && (/^https:\/\//.test(key) || key.startsWith("/"))) return key;
  return null;
}

export function summarizeMine(state: MineInput, ids: string[]): MineSummary {
  const me = new Set(ids);
  const slides = state.deck?.slides ?? [];
  const titleOf = new Map(slides.map((s) => [s.slideNo, s.title]));
  // 같은 문항에 여러 탭으로 답했으면 가장 나중 것
  const mine = new Map<string, QuizResponse>();
  for (const r of state.responses) {
    if (!me.has(r.responderId)) continue;
    const old = mine.get(r.itemId);
    if (!old || r.createdAt >= old.createdAt) mine.set(r.itemId, r);
  }
  const quiz = { total: 0, answered: 0, correct: 0 };
  const progress: MineSummary["progress"] = [];
  for (const slide of slides) {
    for (const item of slide.items) {
      const r = mine.get(item.id);
      if (item.progress) {
        if (r && item.options[r.choiceIndex] !== undefined) progress.push({ slideNo: slide.slideNo, question: item.question, state: item.options[r.choiceIndex] });
        continue;
      }
      if (item.answers.length === 0) continue; // 정답 없는 설문은 세지 않는다
      quiz.total += 1;
      if (!r) continue;
      quiz.answered += 1;
      const picked = r.choiceIndices?.length ? r.choiceIndices : [r.choiceIndex];
      if (item.answers.length > 1 ? sameSet(picked, item.answers) : item.answers.includes(picked[0])) quiz.correct += 1;
    }
  }
  const posts = state.posts
    .filter((p) => me.has(p.ownerId))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((p) => ({ id: p.id, slideNo: p.slideNo, slideTitle: titleOf.get(p.slideNo) ?? "", description: p.description.slice(0, 300), imageUrl: p.imageUrl, createdAt: p.createdAt }));
  // 실습은 실습 번호로 센다 — 실습 장과 가이드 장이 같은 번호를 쓰므로 장 수로 세면 두 번 센다
  const labOf = new Map(slides.filter((s) => s.labNo !== null && s.labNo !== undefined).map((s) => [s.slideNo, s.labNo as number]));
  const labNos = new Set(labOf.values());
  const postedLabs = new Set(posts.map((p) => labOf.get(p.slideNo)).filter((n): n is number => n !== undefined));
  return {
    title: state.session.title || state.session.webDeck?.title || state.session.pdfName || "제목 없는 수업",
    totalSlides: state.session.totalSlides,
    updatedAt: state.session.updatedAt,
    pdfUrl: pdfUrlOf(state.session),
    quiz,
    labs: { total: labNos.size, posted: postedLabs.size },
    progress,
    posts,
    boards: slides
      .filter((s) => s.kind === "lab")
      .sort((a, b) => (a.labNo ?? 0) - (b.labNo ?? 0))
      .map((s) => ({ slideNo: s.slideNo, labNo: s.labNo ?? null, title: s.title, count: state.posts.filter((p) => p.slideNo === s.slideNo).length })),
  };
}
