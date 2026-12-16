import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import BankResume from '@/components/practice/BankResume';
import { listBank, listTheory } from '@/lib/practice/bank';
import { bankUser } from '@/lib/practice/bankLoad';
import { bankPath, bankSubject, MOVED_SUBJECTS } from '@/lib/practice/tree';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ subject: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = bankSubject((await params).subject);
  return { title: `${s?.name ?? '문제은행'} · 배움 오솔길 — ClassFlow`, robots: { index: false, follow: false } };
}

// 문제은행(PRAC-08) 과목 입구. 파이썬 카테고리처럼 목록 없이 이어서 풀 문제로 보낸다(다른 문제는 왼쪽 목차에서).
export default async function BankSubjectPage({ params }: Props) {
  const { subject } = await params;
  if (MOVED_SUBJECTS[subject]) redirect(bankPath(MOVED_SUBJECTS[subject]));
  if (!bankSubject(subject)) notFound();
  const userId = await bankUser(`/practice/bank/${subject}`);
  const items = listBank(subject).map((x) => ({ id: x.id, unit: x.unit }));
  if (!items.length) notFound();
  return <BankResume subject={subject} items={items} theory={listTheory(subject)} userId={userId} />;
}
