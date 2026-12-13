import 'server-only';
import data from '@/content/practice/python-basics.json';
import { isPracticeCategory, type PracticeItem, type PracticeStage } from './categories';
import { outputMatches, wrongBlanks } from './grade';

// 자료실 「파이썬 기초」를 3단계로 바꾼 문제(PRAC-01). scripts/build-practice.mjs가 만든 서버 전용 JSON을 읽는다.
// 빈칸 답·한 줄 답·정답 코드는 여기서만 쓴다(화면으로 미리 보내지 않는다). 발자국 보상은 없다.

interface LibraryProblem {
  id: string; category: string; title: string; story: string;
  blankCode: string; blanks: string[]; lineCode: string; lineAnswer: string; starter: string; solution: string; expected: string;
  locked: boolean;
}

const PROBLEMS = (data as { problems: LibraryProblem[] }).problems.filter((p) => isPracticeCategory(p.category));
const BY_ID = new Map(PROBLEMS.map((p) => [p.id, p]));

export function listLibraryProblems(): PracticeItem[] {
  return PROBLEMS.map((p) => ({
    id: p.id, source: 'library', category: p.category as PracticeItem['category'], title: p.title, story: p.story,
    blankCode: p.blankCode, blankCount: p.blanks.length, lineCode: p.lineCode, starter: p.starter, expected: p.expected, locked: p.locked,
  }));
}

export type LibraryResult = { correct: boolean; wrong: number[] };
export type LibraryAnswer = { blanks: string[] } | { line: string } | { code: string };

/** 1단계는 빈칸 글자, 2·3단계는 브라우저에서 돌린 출력으로 채점한다 */
export function gradeLibrary(id: string, stage: PracticeStage, answer: string[] | { output: string }): LibraryResult | null {
  const p = BY_ID.get(id);
  if (!p || p.locked) return null;
  if (stage === 1) {
    if (!Array.isArray(answer)) return null;
    const wrong = wrongBlanks(answer, p.blanks);
    return { correct: wrong.length === 0, wrong };
  }
  if (Array.isArray(answer)) return null;
  return { correct: outputMatches(answer.output, p.expected), wrong: [] };
}

export function revealLibrary(id: string, stage: PracticeStage): LibraryAnswer | null {
  const p = BY_ID.get(id);
  if (!p || p.locked) return null;
  return stage === 1 ? { blanks: p.blanks } : stage === 2 ? { line: p.lineAnswer } : { code: p.solution };
}
