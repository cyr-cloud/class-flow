import 'server-only';
import data from '@/content/practice/sets.json';
import { listBank, listTheory } from './bank';
import { bankSubject, type BankListItem, type BankTheoryRef } from './tree';
import { isSetId, setRows, type PracticeSet } from './setsModel';

// 강의별 문제 묶음(PRAC-40). 열린 과목의 열린 문제만 담긴다(listBank가 숨김·준비 중 과목을 이미 거른다).
const SETS = (data as unknown as { sets: PracticeSet[] }).sets;

export interface SetItem extends BankListItem { subject: string }
export interface SetTheory extends BankTheoryRef { subject: string }
export interface LoadedSet { id: string; title: string; label?: string; items: SetItem[]; theory: SetTheory[]; subjects: { id: string; name: string; total: number }[] }

export function loadSet(id: string | null | undefined): LoadedSet | null {
  if (!isSetId(id)) return null;
  const set = SETS.find((s) => s.id === id);
  if (!set) return null;
  const items = setRows(set, (subject) => listBank(subject).map((x) => ({ ...x, subject })));
  if (!items.length) return null;
  // 이론 쪽: 묶음에 들어간 단원의 것만. theory: false로 뺄 수 있다
  const theory = set.include.filter((inc) => inc.theory !== false).flatMap((inc) =>
    listTheory(inc.subject).filter((t) => items.some((x) => x.subject === inc.subject && x.unit === t.unit)).map((t) => ({ ...t, subject: inc.subject })));
  // total: 그 과목 전체 문제 수(묶음이 일부만 가져왔을 때 「과목 전체 N문제 중」으로 보여 준다)
  const subjects = [...new Set(items.map((x) => x.subject))].map((s) => ({ id: s, name: bankSubject(s)?.name ?? s, total: listBank(s).length }));
  return { id: set.id, title: set.title, label: set.label, items, theory: theory.filter((t, i, a) => a.findIndex((y) => y.subject === t.subject && y.n === t.n) === i), subjects };
}

/** 문제·이론 쪽 화면에서 쓴다: 이 과목 몫만 */
export function setPart(set: LoadedSet, subject: string) {
  return { items: set.items.filter((x) => x.subject === subject), theory: set.theory.filter((t) => t.subject === subject) };
}
