import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SetResume from '@/components/practice/SetResume';
import { bankUser } from '@/lib/practice/bankLoad';
import { loadSet } from '@/lib/practice/sets';
import { setPath } from '@/lib/practice/setsModel';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ set: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = loadSet((await params).set);
  return { title: `${s?.title ?? '문제 묶음'} · 배움 오솔길 — ClassFlow`, robots: { index: false, follow: false } };
}

// 강의별 문제 묶음 입구(PRAC-40). 과목 입구처럼 목록 없이 이어서 풀 곳(안 읽은 이론 쪽 → 안 푼 문제)으로 보낸다.
export default async function PracticeSetPage({ params }: Props) {
  const { set: id } = await params;
  const set = loadSet(id);
  if (!set) notFound();
  const userId = await bankUser(setPath(set.id));
  return <SetResume setId={set.id} items={set.items.map(({ id: x, unit, subject }) => ({ id: x, unit, subject }))} theory={set.theory.map(({ n, unit, subject }) => ({ n, unit, subject }))} userId={userId} />;
}
