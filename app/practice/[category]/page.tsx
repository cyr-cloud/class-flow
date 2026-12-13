import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PracticeList } from '@/components/practice/PracticeBrowse';
import { isPracticeCategory, practiceCategory } from '@/lib/practice/categories';
import { loadPractice } from '@/lib/practice/load';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ category: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const name = isPracticeCategory(category) ? practiceCategory(category).name : '문제 풀이';
  return { title: `${name} · 문제 풀이 — ClassFlow`, robots: { index: false, follow: false } };
}

// 문제 풀이 탭(PRAC-01) 카테고리 안 문제 목록. 문제마다 1·2·3단계 완료 표시.
export default async function PracticeCategoryPage({ params }: Props) {
  const { category } = await params;
  if (!isPracticeCategory(category)) notFound();
  const data = await loadPractice(`/practice/${category}`);
  const items = data.items.filter((x) => x.category === category).map(({ id, source, category, chapter, title, locked }) => ({ id, source, category, chapter, title, locked }));
  return <PracticeList category={category} items={items} userId={data.userId} trainDone={data.trainDone} trainOpen={data.trainOpen} />;
}
