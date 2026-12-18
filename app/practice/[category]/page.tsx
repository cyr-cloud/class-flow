import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PracticeResume from '@/components/practice/PracticeResume';
import { isPracticeCategory, practiceCategory } from '@/lib/practice/categories';
import { loadPractice } from '@/lib/practice/load';
import { listPyTheory } from '@/lib/practice/pyTheory';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const name = isPracticeCategory(category) ? practiceCategory(category).name : '배움 오솔길';
  return { title: `${name} · 배움 오솔길 — ClassFlow`, robots: { index: false, follow: false } };
}

// 문제 풀이 탭(PRAC-01) 카테고리 입구. 목록 없이 이어서 풀 문제로 바로 보낸다(2026-12-14, 다른 문제는 문제 화면 왼쪽 목차에서 고른다).
export default async function PracticeCategoryPage({ params }: Props) {
  const { category } = await params;
  if (!isPracticeCategory(category)) notFound();
  const data = await loadPractice(`/practice/${category}`);
  const items = data.items.filter((x) => x.category === category).map(({ id, source, locked, chapter }) => ({ id, source, locked, chapter: chapter ?? null }));
  return <PracticeResume category={category} items={items} userId={data.userId} trainDone={data.trainDone} theory={listPyTheory(category)} />;
}
