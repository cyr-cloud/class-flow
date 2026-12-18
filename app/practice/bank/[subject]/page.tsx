import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import BankResume from '@/components/practice/BankResume';
import { listBank, listTheory } from '@/lib/practice/bank';
import { bankUser } from '@/lib/practice/bankLoad';
import { bankPath, bankSubject, MOVED_SUBJECTS } from '@/lib/practice/tree';
import { loadSet, setPart } from '@/lib/practice/sets';
import { setQuery } from '@/lib/practice/setsModel';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ subject: string }>; searchParams?: Promise<{ set?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = bankSubject((await params).subject);
  return { title: `${s?.name ?? '문제은행'} · 배움 오솔길 — ClassFlow`, robots: { index: false, follow: false } };
}

// 문제은행(PRAC-08) 과목 입구. 파이썬 카테고리처럼 목록 없이 이어서 풀 문제로 보낸다(다른 문제는 왼쪽 목차에서).
export default async function BankSubjectPage({ params, searchParams }: Props) {
  const { subject } = await params;
  // 강의별 묶음(PRAC-40)의 다른 과목으로 넘어올 때: 그 과목 몫 안에서 이어 풀기
  const set = loadSet((await searchParams)?.set);
  const part = set ? setPart(set, subject) : null;
  if (part?.items.length) {
    const uid = await bankUser(`/practice/bank/${subject}${setQuery(set!.id)}`);
    return <BankResume subject={subject} items={part.items.map((x) => ({ id: x.id, unit: x.unit }))} theory={part.theory} userId={uid} query={setQuery(set!.id)} />;
  }
  if (MOVED_SUBJECTS[subject]) redirect(bankPath(MOVED_SUBJECTS[subject]));
  if (!bankSubject(subject)) notFound();
  const userId = await bankUser(`/practice/bank/${subject}`);
  const items = listBank(subject).map((x) => ({ id: x.id, unit: x.unit }));
  if (!items.length) notFound();
  return <BankResume subject={subject} items={items} theory={listTheory(subject)} userId={userId} />;
}
