"use client";

// 강의별 문제 묶음(PRAC-40)에서 「이어 풀 곳」을 고른다: 과목 입구(BankResume)와 같은 규칙을 묶음 안에서만.
// 마지막으로 연 문제(묶음 안·아직 안 풂) → 안 푼 첫 문제 → 첫 문제. 그 단원을 시작 안 했고 이론 쪽을 안 읽었으면 이론 쪽부터.
// 2026-12-18 PRAC-41: 입구는 바로 보내지 않고 범위 첫 화면(SetOverview)의 「이어서 풀기」 버튼이 이 주소를 쓴다.

import { bankPath, theoryPath } from "@/lib/practice/tree";
import { setQuery } from "@/lib/practice/setsModel";
import { theoryKey } from "@/lib/practice/theoryRead";
import { bankResumeTarget } from "@/lib/practice/trail";

// 과목이 여럿인 묶음에서도 단원 이름이 겹치지 않게 「과목|단원」으로 묶는다
const key = (subject: string, unit: string) => `${subject}|${unit}`;

export interface SetRow { id: string; unit: string; subject: string }
export interface SetTheoryRow { n: number; unit: string; subject: string }

export function setResumeHref(setId: string, items: SetRow[], theory: SetTheoryRow[], done: Record<string, unknown>, read: ReadonlySet<string>, lasts: Record<string, string>) {
  const lastId = Object.values(lasts).find((id) => items.some((x) => x.id === id));
  const units = items.map((x) => ({ id: x.id, unit: key(x.subject, x.unit) }));
  const refs = theory.map((t, i) => ({ n: i, unit: key(t.subject, t.unit) }));
  const t = bankResumeTarget(units, refs, (id) => !!done[id], (i) => read.has(theoryKey(theory[i].subject, theory[i].n)), lastId);
  const q = setQuery(setId);
  if (!t) return null;
  return t.kind === "theory" ? theoryPath(theory[t.n].subject, theory[t.n].n) + q : bankPath(items.find((x) => x.id === t.id)!.subject, t.id) + q;
}
