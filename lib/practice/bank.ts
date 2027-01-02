import 'server-only';
import data from '@/content/practice/bank.json';
import cert from '@/content/practice/cert.json';
import stepsData from '@/content/practice/steps.json';
import course from '@/content/practice/course.json';
import fixData from '@/content/practice/fix.json';
import certTheory from '@/content/practice/cert-theory.json';
import { outputMatches, wrongBlanks } from './grade';
import { isAllowedOrigin, isCertSubject, isDraftSubject, isOpenBankKind, isSoonSubject, type BankItem, type BankListItem, type BankTheoryRef } from './tree';

// 배움 오솔길 문제은행(PRAC-08). scripts/build-practice-bank.py가 자료실에서 만든 서버 전용 JSON을 읽는다.
// 정답·해설은 여기서만 쓴다: 객관식은 고르면 서버가 채점하고, 읽기 문제는 「정답 보기」를 눌러야 보낸다.

interface StepRow { problem?: string; blankCode: string; blanks: string[]; lineCode: string; lineAnswer: string; starter: string; solution: string; expected: string; files: string[]; note?: string }
/** 코드 고치기(PRAC-48, scripts/build-practice-fix.mjs → fix.json). answer = 해설 */
interface FixRow { starter: string; solution: string; expected: string }
interface Row extends Omit<BankItem, 'steps' | 'blankLabels' | 'sections' | 'fix'> { fix?: FixRow; sections?: BankItem['sections']; answer: string; correct?: number | number[]; step?: StepRow; blanks?: string[][]; why?: (string | null)[]; hint?: string; label?: string[]; blankHint?: string[]; words?: string[] }

// 3단계로 바꾼 문제(scripts/build-practice-steps.mjs → steps.json). 있으면 kind가 steps가 되어 열린다
const STEPS = (stepsData as unknown as { items: Record<string, StepRow> }).items;
const withSteps = (r: Row): Row => {
  const step = STEPS[r.id];
  return step ? { ...r, kind: 'steps', problem: step.problem ?? r.problem, step } : r;
};

// 일반 과목은 자체 제작만, 자격증 기출 모음(cert.json)만 「복원 문제 (…)」도 싣는다(빌드 스크립트가 거르지만 한 번 더)
// 3단계가 아닌 문제(읽기·객관식)는 여기서 빠진다 → 목록·문제 화면·정답 API·그림 모두 응답하지 않는다(BANK_OPEN_KINDS)
// 과정 복습 문제(PRAC-10, scripts/build-practice-course.mjs → course.json)는 3단계 문제가 step을 이미 갖고 있다
// 검토 중 과목(draft)은 개발 서버에서만. 운영 빌드에서는 PRACTICE_SHOW_DRAFTS=1일 때만 싣는다
const showDrafts = process.env.NODE_ENV !== 'production' || process.env.PRACTICE_SHOW_DRAFTS === '1';
// 파이썬 기초에 붙는 코드 고치기 문제(PRAC-48). 공개 플래그(open)가 꺼져 있으면 검토 중 과목처럼 개발 서버에서만 싣는다
// → 운영에서는 목록, 주소, 채점, 정답 보기, 발자국 모두 없다. 플래그는 scripts/practice-fix/python-first.mjs의 COURSE에서 바꾸고 빌드를 다시 돌린다
const FIX = fixData as unknown as { open?: boolean; bonus?: boolean; items: Row[] };
export const PY_FIX_SUBJECT = 'python';
export const PY_FIX_OPEN = FIX.open === true || showDrafts;
/** 중세 캐릭터 2배 SQL(docs/sql/20270103_practice_fix_bonus.sql)을 DB에 적용했는가. 화면 숫자는 이 값만 본다(적용 전에는 1배로 표시) */
export const PY_FIX_BONUS = FIX.bonus === true;
const ROWS = [...(data as unknown as { items: Row[] }).items, ...(cert as unknown as { items: Row[] }).items, ...(course as unknown as { items: Row[] }).items, ...(PY_FIX_OPEN ? FIX.items : FIX.items.filter((r) => r.subject !== PY_FIX_SUBJECT))]
  .map(withSteps)
  .filter((r) => isAllowedOrigin(r.origin, isCertSubject(r.subject)) && isOpenBankKind(r.kind) && (showDrafts || !isDraftSubject(r.subject)) && !isSoonSubject(r.subject));
const BY_ID = new Map(ROWS.map((r) => [r.id, r]));

// 단원 이론 쪽(PRAC-19, scripts/practice-course/<과목>.theory.mjs → course.json theory). 정답이 없는 읽을거리다
interface TheoryRow extends BankTheoryRef { subject: string; body: string }
// 자격증 과목 이론 쪽(PRAC-39)은 cert.json이 기출 연습 사이트에서 다시 만들어지는 파일이라 따로 둔다
const THEORY = [...((course as unknown as { theory?: TheoryRow[] }).theory ?? []), ...((certTheory as unknown as { theory?: TheoryRow[] }).theory ?? [])].filter((t) => showDrafts || !isDraftSubject(t.subject));
export const listTheory = (subject: string): BankTheoryRef[] => THEORY.filter((t) => t.subject === subject).map(({ n, unit, title }) => ({ n, unit, title }));
export const bankTheory = (subject: string, n: number): TheoryRow | null => THEORY.find((t) => t.subject === subject && t.n === n) ?? null;

// 열린 문제가 쓰는 그림만 내준다
const OPEN_IMAGES = new Set(ROWS.flatMap((r) => [...`${r.problem}\n${r.answer}\n${r.sections?.image?.src ?? ''}`.matchAll(/\/api\/practice\/bank\/img\/([0-9a-f]{16}\.webp)/g)].map((m) => m[1])));
export const isOpenBankImage = (name: string): boolean => OPEN_IMAGES.has(name);
// 열린 3단계 문제가 쓰는 연습 데이터(content/practice/data)만 내준다
const OPEN_DATA = new Set(ROWS.flatMap((r) => r.step?.files ?? []));
export const isOpenBankData = (name: string): boolean => OPEN_DATA.has(name);

export function bankIdsBySubject(): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const r of ROWS) if (r.subject !== PY_FIX_SUBJECT) (out[r.subject] ??= []).push(r.id);
  return out;
}

export const listBank = (subject: string): BankListItem[] =>
  ROWS.filter((r) => r.subject === subject).map(({ id, unit, kind, title, mode }) => ({ id, unit, kind, title, ...(mode ? { mode } : {}) }));

/** 파이썬 기초에 붙는 코드 고치기 문제(정답 코드와 해설 없음). unit = 훈련장 장 이름 */
export interface PyFixItem { id: string; chapter: string; title: string; mode: 'edit' | 'bug' | 'add'; level?: number; origin: string; problem: string; starter: string; expected: string }
export const listPyFix = (): PyFixItem[] => ROWS.filter((r) => r.subject === PY_FIX_SUBJECT && r.kind === 'fix' && r.fix && (r.mode === 'edit' || r.mode === 'bug' || r.mode === 'add'))
  .map((r) => ({ id: r.id, chapter: r.unit, title: r.title, mode: r.mode as PyFixItem['mode'], ...(r.level ? { level: r.level } : {}), origin: r.origin, problem: r.problem, starter: r.fix!.starter, expected: r.fix!.expected }));

export function bankItem(id: string): BankItem | null {
  const r = BY_ID.get(id);
  if (!r) return null;
  const { id: rid, origin, subject, unit, kind, title, problem, options, step, fill, level, label, sections, cards, mode, left, right, lines, fix } = r;
  return {
    id: rid, origin, subject, unit, kind, title, problem, ...(options ? { options } : {}), ...(level ? { level } : {}), ...(sections ? { sections } : {}),
    ...(kind === 'order' ? { cards } : kind === 'match' ? { mode, left, right } : kind === 'spot' ? { lines } : {}),
    ...((kind === 'pick' || kind === 'spot') && Array.isArray(r.correct) ? { pickCount: r.correct.length } : {}),
    ...(kind === 'fill' && fill ? { fill, ...(label ? { blankLabels: label } : {}) } : {}),
    ...(kind === 'fix' && fix ? { mode, fix: { starter: fix.starter, expected: fix.expected } } : {}),
    ...(step ? { steps: { blankCode: step.blankCode, blankCount: step.blanks.length, lineCode: step.lineCode, starter: step.starter, expected: step.expected, files: step.files, ...(step.note ? { note: step.note } : {}) } } : {}),
  };
}

export type BankReveal = { answer: string; correct?: number | number[]; blanks?: string[]; code?: string };

export function revealBank(id: string): BankReveal | null {
  const r = BY_ID.get(id);
  if (!r || r.kind === 'steps') return null;
  if (r.kind === 'fix') return r.fix ? { answer: r.answer, code: r.fix.solution } : null;
  return { answer: r.answer, ...(r.kind !== 'fill' && r.kind !== 'read' ? { correct: r.correct } : {}), ...(r.kind === 'fill' && r.blanks ? { blanks: r.blanks.map((b) => b[0]) } : {}) };
}

/** 빈칸 답 비교: 공백을 모두 빼고 대소문자를 무시한다(「두 개」·「2개」처럼 쓰는 방식이 달라도 허용 목록 안이면 맞다) */
const loose = (s: string) => s.replace(/\s+/g, '').toLowerCase();

/** 과정 복습 고르기(PRAC-10): 고른 번호 묶음이 정답 묶음과 같아야 맞다. 맞혔을 때만 해설을 보낸다 */
export function gradePick(id: string, picks: unknown): { correct: boolean; answer?: string; hint?: string } | null {
  const r = BY_ID.get(id);
  const size = r?.kind === 'pick' ? r.options?.length : r?.kind === 'spot' ? r.lines?.length : undefined;
  if (!r || !size || !Array.isArray(r.correct)) return null;
  if (!Array.isArray(picks) || picks.length > size || picks.some((p) => !Number.isInteger(p) || p < 0 || p >= size)) return null;
  const got = new Set(picks as number[]);
  const correct = got.size === r.correct.length && r.correct.every((c) => got.has(c));
  if (correct) return { correct, answer: r.answer };
  // 틀렸을 때: 하나 고르기는 고른 보기가 왜 아닌지(why), 여러 개 고르기는 방향(hint). 정답 번호는 보내지 않는다
  const one = got.size === 1 ? r.why?.[[...got][0]] : null;
  const hint = one ?? r.hint;
  return hint ? { correct, hint } : { correct };
}

/** 순서 놓기·짝맞추기(PRAC-42): 자리마다 번호가 모두 같아야 맞다. 틀리면 맞은 개수와 방향만 알려 준다(어느 자리인지는 보내지 않는다) */
export function gradeArrange(id: string, answer: unknown): { correct: boolean; answer?: string; hint?: string; hit?: number; total?: number } | null {
  const r = BY_ID.get(id);
  if (!r || (r.kind !== 'order' && r.kind !== 'match') || !Array.isArray(r.correct)) return null;
  const want = r.correct, max = r.kind === 'order' ? want.length : r.right?.length ?? 0;
  if (!Array.isArray(answer) || answer.length !== want.length || answer.some((a) => !Number.isInteger(a) || a < 0 || a >= max)) return null;
  const hit = want.filter((w, i) => w === answer[i]).length;
  return hit === want.length ? { correct: true, answer: r.answer } : { correct: false, hit, total: want.length, ...(r.hint ? { hint: r.hint } : {}) };
}

/** 과정 복습 빈칸(PRAC-10): 빈칸마다 허용 답 가운데 하나와 같으면 맞다. 틀린 빈칸 번호(1부터)를 돌려준다. 낱말 보기(PRAC-44)는 틀린 뒤에만 보낸다 */
export function gradeFill(id: string, answers: unknown): { correct: boolean; wrong: number[]; answer?: string; hints?: string[]; words?: string[] } | null {
  const r = BY_ID.get(id);
  if (!r || r.kind !== 'fill' || !r.blanks) return null;
  if (!Array.isArray(answers) || answers.length !== r.blanks.length || answers.some((a) => typeof a !== 'string' || a.length > 200)) return null;
  const wrong = r.blanks.flatMap((ok, i) => (ok.some((o) => loose(o) === loose(answers[i] as string)) ? [] : [i + 1]));
  return wrong.length ? { correct: false, wrong, ...(r.blankHint ? { hints: wrong.map((n) => r.blankHint![n - 1]) } : {}), ...(r.words ? { words: r.words } : {}) } : { correct: true, wrong, answer: r.answer };
}

/** 코드 고치기(PRAC-48): 브라우저에서 돌린 출력을 정답 코드의 출력과 비교한다(3단계의 「전체 쓰기」와 같은 규칙). 맞혔을 때만 해설을 보낸다 */
export function gradeFix(id: string, answer: unknown): { correct: boolean; answer?: string } | null {
  const r = BY_ID.get(id);
  if (!r || r.kind !== 'fix' || !r.fix) return null;
  const out = (answer as { output?: unknown } | null)?.output;
  if (typeof out !== 'string' || out.length > 20000) return null;
  const correct = outputMatches(out, r.fix.expected);
  return correct ? { correct, answer: r.answer } : { correct };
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
  if (!r || r.kind !== 'choice' || !r.options || typeof r.correct !== 'number' || pick < 0 || pick >= r.options.length) return null;
  const correct = pick === r.correct;
  return correct ? { correct, answer: r.answer } : { correct };
}
