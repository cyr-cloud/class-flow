// 오피스 조별 퀴즈(GAME-284). 강사가 대표 자리에 앉아 객관식을 내면 오피스에 있는 사람에게 문제가 뜨고,
// 조원 중 한 명이라도 맞히면 그 조 +1(먼저 맞힌 조 +1 보너스는 켜고 끔). 채점은 마을 서버(chat-server/teamQuiz.mjs)가 한다.
// 여기에는 화면이 쓰는 조 목록 · 처음 묶음 · 이 브라우저에 저장하는 묶음만 둔다.
import { OFFICE_ZONES } from "./office.ts";

/** 조 = 오피스 팀 구역(1팀~11팀). 팀 구역 안에 서 있으면 그 조로, 복도면 문제 화면에서 고른다 */
export const TEAM_QUIZ_TEAMS: string[] = OFFICE_ZONES.filter((z) => z.id.startsWith("team")).map((z) => z.id);
export const teamQuizName = (id: string, names?: Record<string, string>) => names?.[id] || OFFICE_ZONES.find((z) => z.id === id)?.name || id;

/** 문항 배수(2026-12-24 「x2배, x4배 문제도 있게 하면 역전도 가능」). 맞힌 점수와 먼저 맞힌 보너스 모두에 곱한다 */
export type TeamQuizMult = 1 | 2 | 4;
export const TEAM_QUIZ_MULTS: TeamQuizMult[] = [1, 2, 4];
export const multOf = (x: unknown): TeamQuizMult => (x === 2 || x === 4 ? x : 1);
/** 문제가 뜰 때 크게 보여 주는 말. x1은 없음 */
export const multCall = (x: unknown): string | null => (multOf(x) === 4 ? "x4 역전 찬스!" : multOf(x) === 2 ? "x2 찬스!" : null);
export interface TeamQuizQuestion { question: string; choices: [string, string, string, string]; answer: number; x?: TeamQuizMult }
export interface TeamQuizSet { id: string; title: string; questions: TeamQuizQuestion[] }

/** 아직 바꾸지 않은 자리표시. 이게 남아 있으면 내지 않는다 */
export const PLACEHOLDER = "○○";
export const hasPlaceholder = (q: TeamQuizQuestion) => [q.question, ...q.choices].some((t) => t.includes(PLACEHOLDER));

/** 처음 묶음 「강사 퀴즈」(예시). 강사 정보는 지어내지 않고 ○○ 자리로 둔다 — 강사 소개 장을 보고 바꿔서 낸다 */
export const DEFAULT_TEAM_QUIZ_SETS: TeamQuizSet[] = [{
  id: "teacher-intro",
  title: "강사 퀴즈(예시 · ○○ 바꿔서 쓰기)",
  questions: [
    { question: "강사 소개에 나온 강사의 별명은?", choices: ["강사 소개에 나온 ○○", "보기 ○○", "보기 ○○", "보기 ○○"], answer: 0 },
    { question: "강사 소개에 나온 강사가 가르쳐 온 분야가 아닌 것은?", choices: ["보기 ○○", "강사 소개에 없던 ○○", "보기 ○○", "보기 ○○"], answer: 1 },
    { question: "오늘의 약속에 나온 것은?", choices: ["보기 ○○", "보기 ○○", "오늘의 약속에 나온 ○○", "보기 ○○"], answer: 2 },
    { question: "앞 시간에 배운 ○○의 뜻으로 맞는 것은?", choices: ["보기 ○○", "보기 ○○", "보기 ○○", "앞 시간에 배운 뜻 ○○"], answer: 3 },
  ],
}];

/** 마을 서버가 보내는 모습(chat-server/teamQuiz.mjs teamQuizView) */
export interface TeamQuizRow { team: string; picked: number; right: number; correct: boolean; first: boolean; gained: number }
export interface TeamQuizWire {
  phase: "idle" | "ask" | "reveal" | "done"; no: number; bonus: boolean; host: string | null; teams: string[]; scores: Record<string, number>; played?: string[];
  question?: { no: number; x?: number; question: string; choices: string[] }; answered?: Record<string, number>; total?: number;
  mine?: { team: string; choice: number };
  last?: { no: number; x?: number; question: string; choices: string[]; answer: number; rows: TeamQuizRow[]; first: string | null; before?: Record<string, number>; counts: number[] };
  final?: { team: string; score: number; rank: number }[];
}

/** 리더보드 한 줄 */
export interface BoardRow { team: string; score: number; rank: number; prevScore: number; prevRank: number | null; gained: number }
const ordered = (scores: Record<string, number>, teams: string[]) =>
  [...teams].sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0) || a.localeCompare(b, "en", { numeric: true }));
const ranks = (scores: Record<string, number>, order: string[]) => {
  const out: Record<string, number> = {};
  order.forEach((t, i) => { out[t] = i > 0 && (scores[t] ?? 0) === (scores[order[i - 1]] ?? 0) ? out[order[i - 1]] : i + 1; });
  return out;
};
/** 리더보드 줄(점수 높은 순, 같은 점수는 같은 등수). 한 번이라도 답한 조와 점수 있는 조를 보인다.
 *  before를 주면 공개 직전 등수(prevRank)와 오른 점수(gained)를 같이 센다 → 순위가 오른 줄에 ▲ */
export function boardRows(scores: Record<string, number>, played: string[] = [], before?: Record<string, number>): BoardRow[] {
  const teams = [...new Set([...played, ...Object.keys(scores).filter((t) => (scores[t] ?? 0) > 0)])];
  const order = ordered(scores, teams), now = ranks(scores, order);
  const prev = before ? ranks(before, ordered(before, teams)) : null;
  return order.map((team) => ({ team, score: scores[team] ?? 0, rank: now[team], prevScore: before?.[team] ?? scores[team] ?? 0, prevRank: prev ? prev[team] : null, gained: before ? (scores[team] ?? 0) - (before[team] ?? 0) : 0 }));
}

// 강사가 만든 묶음은 이 브라우저에만 저장한다(서버 저장 없음 → DB를 바꾸지 않는다). 정답이 들어 있어 서버에 올리지 않는다
const KEY = "classflow:team-quiz-sets";
const listeners = new Set<() => void>();
let cache: { raw: string | null; sets: TeamQuizSet[] } = { raw: null, sets: [] };
const isQuestion = (q: unknown): q is TeamQuizQuestion => !!q && typeof (q as TeamQuizQuestion).question === "string" && Array.isArray((q as TeamQuizQuestion).choices) && (q as TeamQuizQuestion).choices.length === 4 && Number.isInteger((q as TeamQuizQuestion).answer) && [undefined, 1, 2, 4].includes((q as TeamQuizQuestion).x);
function readSaved(): TeamQuizSet[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* 저장소를 못 쓰면 처음 묶음만 */ }
  if (raw === cache.raw) return cache.sets;
  let sets: TeamQuizSet[] = [];
  try {
    const v = raw ? JSON.parse(raw) : [];
    if (Array.isArray(v)) sets = v.filter((s) => s && typeof s.id === "string" && typeof s.title === "string" && Array.isArray(s.questions) && s.questions.every(isQuestion));
  } catch { sets = []; }
  cache = { raw, sets };
  return sets;
}
const EMPTY: TeamQuizSet[] = [];
export const savedTeamQuizSets = {
  read: readSaved,
  server: (): TeamQuizSet[] => EMPTY,
  subscribe(fn: () => void): () => void {
    listeners.add(fn);
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) fn(); };
    window.addEventListener("storage", onStorage);
    return () => { listeners.delete(fn); window.removeEventListener("storage", onStorage); };
  },
  save(set: TeamQuizSet): void {
    const next = [...readSaved().filter((s) => s.id !== set.id), set];
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* 저장 못 하면 이번 화면에서만 */ }
    listeners.forEach((fn) => fn());
  },
  remove(id: string): void {
    try { localStorage.setItem(KEY, JSON.stringify(readSaved().filter((s) => s.id !== id))); } catch { /* 그대로 둔다 */ }
    listeners.forEach((fn) => fn());
  },
};
