"use client";

// 문제 풀이 탭(PRAC-01) 카테고리를 누르면 목록을 거치지 않고 이어서 풀 문제로 바로 간다.
// 2026-12-14 사용자 「뎁스를 너무 쪼갠 것 같은데 굳이 여기서 또 선택하게 하지 말고 바로 푼 문제부터 이어서 풀게 해, 어차피 사이드바에서 다른 문제 이동 가능하잖아」
// 자료실 진도는 이 브라우저에 있어서 서버가 모른다 → 브라우저에서 진도를 읽은 뒤 고른다.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { practicePath, pyTheoryPath, PY_THEORY_SUBJECT, type PracticeCategoryId, type PracticeSource, type PyTheoryRef, type StageDone } from "@/lib/practice/categories";
import { theoryKey, useTheoryRead } from "@/lib/practice/theoryRead";
import { useDone } from "@/components/practice/PracticeBrowse";
import { usePracticeLast } from "@/lib/practice/progress";

interface Item { id: string; source: PracticeSource; locked: boolean; chapter?: string | null }
interface Props { category: PracticeCategoryId; items: Item[]; userId: string; trainDone: Record<string, StageDone[]>; theory?: PyTheoryRef[] }

const subscribeReady = () => () => {};

export default function PracticeResume({ category, items, userId, trainDone, theory = [] }: Props) {
  const router = useRouter();
  const doneOf = useDone(userId, trainDone);
  const ready = useSyncExternalStore(subscribeReady, () => true, () => false);
  const open = items.filter((x) => !x.locked);
  // 이 카테고리에서 마지막으로 연 문제(아직 안 끝났으면) → 끝까지(3단계) 안 푼 첫 문제 → 다 풀었으면 첫 문제
  const lastId = usePracticeLast(userId).byCat[category];
  const last = open.find((x) => x.id === lastId && doneOf(x).length < 3);
  const target = last ?? open.find((x) => doneOf(x).length < 3) ?? open[0];
  // 장 이론 쪽(PRAC-38): 그 장을 아직 시작 안 했고(한 단계도 안 풂 · 마을 훈련장 기록 포함) 이론 쪽을 안 읽었으면 이론 쪽부터
  const read = useTheoryRead(userId);
  const t = target && target.source !== "library" ? theory.find((y) => y.chapter === target.chapter) : undefined;
  const started = !!t && open.some((x) => x.source !== "library" && x.chapter === t.chapter && doneOf(x).length > 0);
  const href = !target ? "" : t && !started && !read.has(theoryKey(PY_THEORY_SUBJECT, t.n)) ? pyTheoryPath(category, t.n) : practicePath(category, target.id);
  useEffect(() => {
    if (ready && href) router.replace(href);
  }, [ready, href, router]);

  if (!target) return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute">아직 이 카테고리에 문제가 없어요. <Link href="/practice" className="underline">카테고리로</Link></main>;
  return <main className="mx-auto max-w-md px-6 py-20 text-sm text-mute" role="status">이어서 풀 문제를 여는 중이에요… <Link href={href} className="underline">바로 가기</Link></main>;
}
