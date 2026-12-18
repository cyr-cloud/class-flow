import 'server-only';
import data from '@/content/practice/py-theory.json';
import { categoryOfChapter, type PracticeCategoryId, type PyTheoryRef } from './categories';

// 파이썬 기초 장 이론 쪽(PRAC-38). 훈련장 장(「6. 조건문 if」 꼴)마다 한 쪽. 문제가 아니라 채점·발자국·진도와 상관없고,
// 마을 훈련장 화면과 DB 함수는 이 파일을 쓰지 않는다.
interface Row extends PyTheoryRef { body: string }
const ROWS = (data as unknown as { theory: Row[] }).theory;

/** 이 카테고리에 속한 장의 이론 쪽 목록(본문 없이) */
export const listPyTheory = (category: PracticeCategoryId): PyTheoryRef[] =>
  ROWS.filter((t) => categoryOfChapter(t.chapter) === category).map(({ n, chapter, title }) => ({ n, chapter, title }));

export const pyTheory = (n: number): Row | null => ROWS.find((t) => t.n === n) ?? null;
