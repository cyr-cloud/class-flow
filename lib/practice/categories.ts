// 문제 풀이 탭(PRAC-01, 2026-12-13). 마을 밖에서 파이썬 문제를 훈련장과 같은 3단계로 푼다.
// 사용자 결정: 1차는 파이썬만 · 로그인한 회원에게 공개 · 인프런 강의 연계 문제(유료)는 나중에 잠금(locked)으로 붙인다.
// 이 파일은 화면·서버 양쪽에서 쓴다. 정답은 들어 있지 않다.

export type PracticeCategoryId = 'basics' | 'collections' | 'flow' | 'functions' | 'modules';

export interface PracticeCategory {
  id: PracticeCategoryId;
  name: string;
  blurb: string;
  /** 유료(인프런 강의 연계) 카테고리 자리. 지금은 모두 false */
  locked: boolean;
}

export const PRACTICE_CATEGORIES: readonly PracticeCategory[] = [
  { id: 'basics', name: '출력, 변수, 자료형', blurb: 'print, 변수, 자료형, 연산자', locked: false },
  { id: 'collections', name: '문자열과 컬렉션', blurb: '문자열, 리스트, 튜플, 딕셔너리, 집합', locked: false },
  { id: 'flow', name: '조건과 반복', blurb: 'if, for, while', locked: false },
  { id: 'functions', name: '함수', blurb: 'def, return, lambda, map, filter', locked: false },
  { id: 'modules', name: '모듈, 파일, 객체', blurb: '클래스, 상속, 예외, 모듈, 심화 문법, 종합 응용', locked: false },
];

export const isPracticeCategory = (v: unknown): v is PracticeCategoryId => PRACTICE_CATEGORIES.some((c) => c.id === v);
export const practiceCategory = (id: PracticeCategoryId) => PRACTICE_CATEGORIES.find((c) => c.id === id)!;

/** 마을 훈련장 장(chapter, 「6. 조건문 if」 꼴)을 카테고리로. 15장 심화 문법은 마지막 칸에 둔다 */
export function categoryOfChapter(chapter: string | null | undefined): PracticeCategoryId {
  const n = Number(/^(\d+)\./.exec(chapter ?? '')?.[1]);
  if (n >= 1 && n <= 3) return 'basics';
  if (n === 4 || n === 5 || n === 9) return 'collections';
  if (n >= 6 && n <= 8) return 'flow';
  if (n === 10) return 'functions';
  return 'modules';
}

/** fix = 코드 고치기(PRAC-48). 훈련장 장 아래, 따라 치기 문제 다음에 붙는다 */
export type PracticeSource = 'train' | 'library' | 'fix';
export type PracticeFixMode = 'edit' | 'bug' | 'add';
export type PracticeStage = 1 | 2 | 3;

/** 화면으로 보내는 문제(정답·빈칸 답 없음). 출력 예시(expected)는 훈련장처럼 문제의 일부로 보여 준다 */
export interface PracticeItem {
  id: string;
  source: PracticeSource;
  category: PracticeCategoryId;
  /** 훈련장 문제의 장 이름(목록 묶음) */
  chapter?: string | null;
  title: string;
  story: string;
  blankCode: string;
  blankCount: number;
  lineCode: string;
  starter: string;
  expected: string;
  locked: boolean;
  /** 코드 고치기 문제만: 유형, 문제 글, 난이도, 출처. 처음 코드는 starter, 출력 예시는 expected에 둔다. 정답 코드와 해설은 없다 */
  fix?: { mode: PracticeFixMode; problem: string; level?: number; origin: string };
}

/** 코드 고치기 문제(PRAC-48)를 같은 장의 따라 치기 문제 바로 뒤에 끼운다. 그 장의 훈련 문제가 없으면 훈련 문제 뒤에 장 순서대로 붙인다 */
export function weaveFix<T extends { id: string; chapter?: string | null }>(train: T[], fix: T[]): T[] {
  if (!fix.length) return train;
  const out: T[] = [];
  const used = new Set<string>();
  train.forEach((x, i) => {
    out.push(x);
    if (x.chapter && train[i + 1]?.chapter !== x.chapter) for (const f of fix) if (f.chapter === x.chapter && !used.has(f.id)) { out.push(f); used.add(f.id); }
  });
  return [...out, ...fix.filter((f) => !used.has(f.id))];
}

export interface StageDone { stage: PracticeStage; revealed: boolean }

export const practicePath = (category: PracticeCategoryId, id?: string) => `/practice/${category}${id ? `/${encodeURIComponent(id)}` : ''}`;
export const isLibraryId = (v: unknown): v is string => typeof v === 'string' && /^PB-\d{3}$/.test(v);
export const isTrainId = (v: unknown): v is string => typeof v === 'string' && /^TR-\d{3}$/.test(v);

/** 파이썬 기초 장(chapter) 이론 쪽(PRAC-38, 2026-12-18 사용자 「파이썬 기초 쪽에도 이론장 빠진거 다 채워야할듯」). 본문은 서버(lib/practice/pyTheory.ts)에서만 읽는다 */
export interface PyTheoryRef { n: number; chapter: string; title: string }
export const pyTheoryPath = (category: PracticeCategoryId, n: number) => `/practice/${category}/theory/${n}`;
/** 「읽음」 표시 키(lib/practice/theoryRead.ts의 theoryKey와 같은 꼴) */
export const PY_THEORY_SUBJECT = 'python';
