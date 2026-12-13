import type { Metadata } from 'next';
import { PracticeHome } from '@/components/practice/PracticeBrowse';
import { loadPractice } from '@/lib/practice/load';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '문제 풀이 · 파이썬 — ClassFlow', robots: { index: false, follow: false } };

// 문제 풀이 탭(PRAC-01, 2026-12-13). 마을 밖에서 파이썬 문제를 카테고리별로 3단계로 푼다. 로그인 회원만.
export default async function PracticePage() {
  const data = await loadPractice('/practice');
  const items = data.items.map(({ id, source, category, chapter, title, locked }) => ({ id, source, category, chapter, title, locked }));
  return <PracticeHome items={items} userId={data.userId} trainDone={data.trainDone} trainOpen={data.trainOpen} />;
}
