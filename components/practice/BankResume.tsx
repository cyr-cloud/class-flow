"use client";

// 문제은행(PRAC-08) 과목 입구: 마지막으로 연 문제(아직 안 풀었으면) → 안 푼 첫 문제 → 첫 문제로 바로 보낸다.
// 진도가 이 브라우저에 있어서 브라우저에서 고른다(PracticeResume과 같은 방식).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { bankPath } from "@/lib/practice/tree";
import { useBankLast, useBankProgress } from "@/lib/practice/bankProgress";

const subscribeReady = () => () => {};

export default function BankResume({ subject, ids, userId }: { subject: string; ids: string[]; userId: string }) {
  const router = useRouter();
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const done = useBankProgress(userId);
  const lastId = useBankLast(userId)[subject];
  const target = (lastId && ids.includes(lastId) && !done[lastId] ? lastId : null) ?? ids.find((id) => !done[id]) ?? ids[0];
  useEffect(() => { if (ready && target) router.replace(bankPath(subject, target)); }, [ready, target, subject, router]);
  return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute" role="status">이어서 풀 문제를 여는 중이에요… <Link href={bankPath(subject, target)} className="underline">바로 가기</Link></main>;
}
