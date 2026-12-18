import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BankTrail } from '@/components/practice/Trail';
import BankNav from '@/components/practice/BankNav';
import PracticeCrumbs from '@/components/practice/PracticeCrumbs';
import PracticeLayout from '@/components/practice/PracticeLayout';
import TheoryReader from '@/components/practice/TheoryReader';
import { bankTheory, listBank, listTheory } from '@/lib/practice/bank';
import { bankUser } from '@/lib/practice/bankLoad';
import { bankPath, bankSubject, groupName, theoryPath, unitsOf } from '@/lib/practice/tree';
import { loadSet, setPart } from '@/lib/practice/sets';
import { setQuery } from '@/lib/practice/setsModel';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '이론 정리 · 배움 오솔길 — ClassFlow', robots: { index: false, follow: false } };

type Props = { params: Promise<{ subject: string; n: string }>; searchParams: Promise<{ set?: string }> };

// 단원 이론 쪽(PRAC-19, 2026-12-15 사용자 「자료만 보는 사람들을 위해 문제 관련 이론 내용도 문제 풀기 전에 중간중간」).
// 단원 첫 문제 앞에 읽는 한 화면 분량 정리. 문제가 아니라 채점·발자국·오답 노트·진도 숫자와 상관없다.
export default async function BankTheoryPage({ params, searchParams }: Props) {
  const { subject, n: raw } = await params;
  const set = loadSet((await searchParams).set);
  const part = set ? setPart(set, subject) : null;
  const inSet = !!part?.theory.some((t) => t.n === Number(raw));
  const q = inSet ? setQuery(set!.id) : '';
  const s = bankSubject(subject);
  const n = Number(raw);
  if (!s || !Number.isInteger(n)) notFound();
  const t = bankTheory(subject, n);
  if (!t) notFound();
  const userId = await bankUser(theoryPath(subject, n) + q);
  const list = inSet ? part!.items : listBank(subject);
  const theory = inSet ? part!.theory : listTheory(subject);
  const first = list.find((x) => x.unit === t.unit);
  const prevUnit = theory.find((y) => y.n === n - 1)?.unit;
  const before = prevUnit ? list.filter((x) => x.unit === prevUnit).at(-1) : undefined;
  return (
    <PracticeLayout
      trail={<BankTrail subject={subject} units={unitsOf(list)} userId={userId} theory={theory} />}
      nav={<BankNav subject={subject} subjectName={s.name} groupName={groupName(s.group)} items={list} current={`theory/${n}`} userId={userId} theory={theory} set={inSet ? { id: set!.id, title: set!.title, others: set!.subjects.filter((x) => x.id !== subject), units: new Set(set!.items.map((x) => `${x.subject}|${x.unit}`)).size, count: set!.items.length } : undefined} />}
      crumbs={<PracticeCrumbs group={groupName(s.group)} subject={{ name: s.name, href: bankPath(subject) }} unit={t.unit} />}>
      <TheoryReader userId={userId} readKey={`${subject}:${n}`} title={t.title} unit={t.unit} body={t.body}
        first={first ? { href: bankPath(subject, first.id) + q, title: first.title.replace(/`/g, '') } : null}
        prev={before ? { href: bankPath(subject, before.id) + q, title: before.title.replace(/`/g, '') } : null} />
    </PracticeLayout>
  );
}
