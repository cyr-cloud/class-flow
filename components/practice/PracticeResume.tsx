"use client";

// 문제 풀이 탭(PRAC-01) 카테고리를 누르면 목록을 거치지 않고 이어서 풀 문제로 바로 간다.
// 2026-12-14 사용자 「뎁스를 너무 쪼갠 것 같은데 굳이 여기서 또 선택하게 하지 말고 바로 푼 문제부터 이어서 풀게 해, 어차피 사이드바에서 다른 문제 이동 가능하잖아」
// 자료실 진도는 이 브라우저에 있어서 서버가 모른다 → 브라우저에서 진도를 읽은 뒤 고른다.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { practicePath, type PracticeCategoryId, type PracticeSource, type StageDone } from "@/lib/practice/categories";
import { useDone } from "@/components/practice/PracticeBrowse";
import { usePracticeLast } from "@/lib/practice/progress";

interface Item { id: string; source: PracticeSource; locked: boolean }
interface Props { category: PracticeCategoryId; items: Item[]; userId: string; trainDone: Record<string, StageDone[]> }

const subscribeReady = () => () => {};

export default function PracticeResume({ category, items, userId, trainDone }: Props) {
  const router = useRouter();
  const doneOf = useDone(userId, trainDone);
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const open = items.filter((x) => !x.locked);
  // 이 카테고리에서 마지막으로 연 문제(아직 안 끝났으면) → 끝까지(3단계) 안 푼 첫 문제 → 다 풀었으면 첫 문제
  const lastId = usePracticeLast(userId).byCat[category];
  const last = open.find((x) => x.id === lastId && doneOf(x).length < 3);
  const target = last ?? open.find((x) => doneOf(x).length < 3) ?? open[0];
  useEffect(() => {
    if (ready && target) router.replace(practicePath(category, target.id));
  }, [ready, target, category, router]);

  if (!target) return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute">아직 이 카테고리에 문제가 없어요. <Link href="/practice" className="underline">카테고리로</Link></main>;
  return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute" role="status">이어서 풀 문제를 여는 중이에요… <Link href={practicePath(category, target.id)} className="underline">바로 가기</Link></main>;
}
