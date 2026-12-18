import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SetOverview from '@/components/practice/SetOverview';
import { bankUser } from '@/lib/practice/bankLoad';
import { loadSet } from '@/lib/practice/sets';
import { setPath } from '@/lib/practice/setsModel';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ set: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = loadSet((await params).set);
  return { title: `${s?.title ?? '문제 묶음'} · 배움 오솔길 — ClassFlow`, robots: { index: false, follow: false } };
}

// 강의별 문제 묶음 입구(PRAC-40). PRAC-41부터 바로 보내지 않고 이 강의의 범위(단원·문제 수·내 진도)를 먼저 보여 준다.
export default async function PracticeSetPage({ params }: Props) {
  const { set: id } = await params;
  const set = loadSet(id);
  if (!set) notFound();
  const userId = await bankUser(setPath(set.id));
  return (
    <SetOverview setId={set.id} title={set.title} label={set.label} userId={userId} subjects={set.subjects}
      items={set.items.map(({ id: x, unit, subject }) => ({ id: x, unit, subject }))}
      theory={set.theory.map(({ n, unit, subject }) => ({ n, unit, subject }))} />
  );
}
