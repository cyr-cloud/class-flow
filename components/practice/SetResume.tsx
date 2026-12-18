"use client";

// 강의별 문제 묶음(PRAC-40) 입구: 과목 입구(BankResume)와 같은 규칙을 묶음 안에서만 쓴다.
// 마지막으로 연 문제(묶음 안·아직 안 풂) → 안 푼 첫 문제 → 첫 문제. 그 단원을 시작 안 했고 이론 쪽을 안 읽었으면 이론 쪽부터.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { bankPath, theoryPath } from "@/lib/practice/tree";
import { setQuery } from "@/lib/practice/setsModel";
import { theoryKey, useTheoryRead } from "@/lib/practice/theoryRead";
import { bankResumeTarget } from "@/lib/practice/trail";
import { useBankLast, useBankProgress } from "@/lib/practice/bankProgress";

const subscribeReady = () => () => {};
// 과목이 여럿인 묶음에서도 단원 이름이 겹치지 않게 「과목|단원」으로 묶는다
const key = (subject: string, unit: string) => `${subject}|${unit}`;

interface Props { setId: string; items: { id: string; unit: string; subject: string }[]; theory: { n: number; unit: string; subject: string }[]; userId: string }

export default function SetResume({ setId, items, theory, userId }: Props) {
  const router = useRouter();
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const done = useBankProgress(userId);
  const lasts = useBankLast(userId);
  const read = useTheoryRead(userId);
  const lastId = Object.values(lasts).find((id) => items.some((x) => x.id === id));
  const units = items.map((x) => ({ id: x.id, unit: key(x.subject, x.unit) }));
  const refs = theory.map((t, i) => ({ n: i, unit: key(t.subject, t.unit) }));
  const t = bankResumeTarget(units, refs, (id) => !!done[id], (i) => read.has(theoryKey(theory[i].subject, theory[i].n)), lastId);
  const q = setQuery(setId);
  const href = !t ? "/practice" : t.kind === "theory" ? theoryPath(theory[t.n].subject, theory[t.n].n) + q
    : bankPath(items.find((x) => x.id === t.id)!.subject, t.id) + q;
  useEffect(() => { if (ready && t) router.replace(href); }, [ready, t, href, router]);
  return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute" role="status">이어서 볼 곳을 여는 중이에요… <Link href={href} className="underline">바로 가기</Link></main>;
}
