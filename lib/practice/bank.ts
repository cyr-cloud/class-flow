import 'server-only';
import data from '@/content/practice/bank.json';
import cert from '@/content/practice/cert.json';
import { isAllowedOrigin, isCertSubject, isOpenBankKind, type BankItem, type BankListItem } from './tree';

// 빈칸 놀이터 문제은행(PRAC-08). scripts/build-practice-bank.py가 자료실에서 만든 서버 전용 JSON을 읽는다.
// 정답·해설은 여기서만 쓴다: 객관식은 고르면 서버가 채점하고, 읽기 문제는 「정답 보기」를 눌러야 보낸다.

interface Row extends BankItem { answer: string; correct?: number }

// 일반 과목은 자체 제작만, 자격증 기출 모음(cert.json)만 「복원 문제 (…)」도 싣는다(빌드 스크립트가 거르지만 한 번 더)
// 3단계가 아닌 문제(읽기·객관식)는 여기서 빠진다 → 목록·문제 화면·정답 API·그림 모두 응답하지 않는다(BANK_OPEN_KINDS)
const ROWS = [...(data as unknown as { items: Row[] }).items, ...(cert as unknown as { items: Row[] }).items]
  .filter((r) => isAllowedOrigin(r.origin, isCertSubject(r.subject)) && isOpenBankKind(r.kind));
const BY_ID = new Map(ROWS.map((r) => [r.id, r]));

// 열린 문제가 쓰는 그림만 내준다
const OPEN_IMAGES = new Set(ROWS.flatMap((r) => [...`${r.problem}\n${r.answer}`.matchAll(/\/api\/practice\/bank\/img\/([0-9a-f]{16}\.webp)/g)].map((m) => m[1])));
export const isOpenBankImage = (name: string): boolean => OPEN_IMAGES.has(name);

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
  const { id: rid, origin, subject, unit, kind, title, problem, options } = r;
  return { id: rid, origin, subject, unit, kind, title, problem, ...(options ? { options } : {}) };
}

export type BankReveal = { answer: string; correct?: number };

export function revealBank(id: string): BankReveal | null {
  const r = BY_ID.get(id);
  return r ? { answer: r.answer, ...(r.kind === 'choice' ? { correct: r.correct } : {}) } : null;
}

/** 객관식 채점. 맞든 틀리든 해설은 함께 보낸다(틀리면 다시 고를 수 있게 정답 번호는 맞혔을 때만) */
export function gradeBank(id: string, pick: number): { correct: boolean; answer?: string } | null {
  const r = BY_ID.get(id);
  if (!r || r.kind !== 'choice' || !r.options || pick < 0 || pick >= r.options.length) return null;
  const correct = pick === r.correct;
  return correct ? { correct, answer: r.answer } : { correct };
}
