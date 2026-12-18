"use client";

// 문제은행(PRAC-08) 과목 입구: 마지막으로 연 문제(아직 안 풀었으면) → 안 푼 첫 문제 → 첫 문제로 바로 보낸다.
// 그 단원을 아직 시작 안 했고 이론 쪽을 안 읽었으면 이론 쪽부터(PRAC-28).
// 진도가 이 브라우저에 있어서 브라우저에서 고른다(PracticeResume과 같은 방식).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { bankPath, theoryPath, type BankTheoryRef } from "@/lib/practice/tree";
import { theoryKey, useTheoryRead } from "@/lib/practice/theoryRead";
import { bankResumeTarget } from "@/lib/practice/trail";
import { useBankLast, useBankProgress } from "@/lib/practice/bankProgress";

const subscribeReady = () => () => {};

export default function BankResume({ subject, items, theory, userId, query = "" }: { subject: string; items: { id: string; unit: string }[]; theory: BankTheoryRef[]; userId: string; query?: string }) {
  const router = useRouter();
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const done = useBankProgress(userId);
  const lastId = useBankLast(userId)[subject];
  const read = useTheoryRead(userId);
  const t = bankResumeTarget(items, theory, (id) => !!done[id], (n) => read.has(theoryKey(subject, n)), lastId);
  const href = !t ? bankPath(subject) : (t.kind === "theory" ? theoryPath(subject, t.n) : bankPath(subject, t.id)) + query;
  useEffect(() => { if (ready && t) router.replace(href); }, [ready, t, href, router]);
  return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute" role="status">이어서 볼 곳을 여는 중이에요… <Link href={href} className="underline">바로 가기</Link></main>;
}
