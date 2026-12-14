import 'server-only';
import data from '@/content/practice/bank.json';
import cert from '@/content/practice/cert.json';
import stepsData from '@/content/practice/steps.json';
import { outputMatches, wrongBlanks } from './grade';
import { isAllowedOrigin, isCertSubject, isOpenBankKind, type BankItem, type BankListItem } from './tree';

// 빈칸 놀이터 문제은행(PRAC-08). scripts/build-practice-bank.py가 자료실에서 만든 서버 전용 JSON을 읽는다.
// 정답·해설은 여기서만 쓴다: 객관식은 고르면 서버가 채점하고, 읽기 문제는 「정답 보기」를 눌러야 보낸다.

interface StepRow { problem?: string; blankCode: string; blanks: string[]; lineCode: string; lineAnswer: string; starter: string; solution: string; expected: string; files: string[]; note?: string }
interface Row extends Omit<BankItem, 'steps'> { answer: string; correct?: number; step?: StepRow }

// 3단계로 바꾼 문제(scripts/build-practice-steps.mjs → steps.json). 있으면 kind가 steps가 되어 열린다
const STEPS = (stepsData as unknown as { items: Record<string, StepRow> }).items;
const withSteps = (r: Row): Row => {
  const step = STEPS[r.id];
  return step ? { ...r, kind: 'steps', problem: step.problem ?? r.problem, step } : r;
};

// 일반 과목은 자체 제작만, 자격증 기출 모음(cert.json)만 「복원 문제 (…)」도 싣는다(빌드 스크립트가 거르지만 한 번 더)
// 3단계가 아닌 문제(읽기·객관식)는 여기서 빠진다 → 목록·문제 화면·정답 API·그림 모두 응답하지 않는다(BANK_OPEN_KINDS)
const ROWS = [...(data as unknown as { items: Row[] }).items, ...(cert as unknown as { items: Row[] }).items]
  .map(withSteps)
  .filter((r) => isAllowedOrigin(r.origin, isCertSubject(r.subject)) && isOpenBankKind(r.kind));
const BY_ID = new Map(ROWS.map((r) => [r.id, r]));

// 열린 문제가 쓰는 그림만 내준다
const OPEN_IMAGES = new Set(ROWS.flatMap((r) => [...`${r.problem}\n${r.answer}`.matchAll(/\/api\/practice\/bank\/img\/([0-9a-f]{16}\.webp)/g)].map((m) => m[1])));
export const isOpenBankImage = (name: string): boolean => OPEN_IMAGES.has(name);
// 열린 3단계 문제가 쓰는 연습 데이터(content/practice/data)만 내준다
const OPEN_DATA = new Set(ROWS.flatMap((r) => r.step?.files ?? []));
export const isOpenBankData = (name: string): boolean => OPEN_DATA.has(name);

export function bankIdsBySubject(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of ROWS) (out[r.subject] ??= []).push(r.id);
  return out;
}

export const listBank = (subject: string): BankListItem[] =>
  ROWS.filter((r) => r.subject === subject).map(({ id, unit, kind, title }) => ({ id, unit, kind, title }));

export function bankItem(id: string): BankItem | null {
  const r = BY_ID.get(id);
  if (!r) return null;
  const { id: rid, origin, subject, unit, kind, title, problem, options, step } = r;
  return {
    id: rid, origin, subject, unit, kind, title, problem, ...(options ? { options } : {}),
    ...(step ? { steps: { blankCode: step.blankCode, blankCount: step.blanks.length, lineCode: step.lineCode, starter: step.starter, expected: step.expected, files: step.files, ...(step.note ? { note: step.note } : {}) } } : {}),
  };
}

export type BankReveal = { answer: string; correct?: number };

export function revealBank(id: string): BankReveal | null {
  const r = BY_ID.get(id);
  return r && r.kind !== 'steps' ? { answer: r.answer, ...(r.kind === 'choice' ? { correct: r.correct } : {}) } : null;
}

export type StepStage = 1 | 2 | 3;
export type StepAnswer = { blanks: string[] } | { line: string } | { code: string };

/** 3단계 채점: 1단계는 빈칸 글자, 2·3단계는 브라우저에서 돌린 출력(파이썬 기초와 같은 규칙) */
export function gradeSteps(id: string, stage: StepStage, answer: unknown): { correct: boolean; wrong: number[] } | null {
  const s = BY_ID.get(id)?.step;
  if (!s) return null;
  if (stage === 1) {
    if (!Array.isArray(answer) || answer.length > 20 || answer.some((a) => typeof a !== 'string' || a.length > 200)) return null;
    const wrong = wrongBlanks(answer as string[], s.blanks);
    return { correct: wrong.length === 0, wrong };
  }
  const out = (answer as { output?: unknown } | null)?.output;
  if (typeof out !== 'string' || out.length > 20000) return null;
  return { correct: outputMatches(out, s.expected), wrong: [] };
}

export function revealSteps(id: string, stage: StepStage): StepAnswer | null {
  const s = BY_ID.get(id)?.step;
  if (!s) return null;
  return stage === 1 ? { blanks: s.blanks } : stage === 2 ? { line: s.lineAnswer } : { code: s.solution };
}

/** 객관식 채점. 맞든 틀리든 해설은 함께 보낸다(틀리면 다시 고를 수 있게 정답 번호는 맞혔을 때만) */
export function gradeBank(id: string, pick: number): { correct: boolean; answer?: string } | null {
  const r = BY_ID.get(id);
  if (!r || r.kind !== 'choice' || !r.options || pick < 0 || pick >= r.options.length) return null;
  const correct = pick === r.correct;
  return correct ? { correct, answer: r.answer } : { correct };
}
