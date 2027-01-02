import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PyTrail } from '@/components/practice/Trail';
import PracticeNav from '@/components/practice/PracticeNav';
import PracticeLayout from '@/components/practice/PracticeLayout';
import PracticeCrumbs from '@/components/practice/PracticeCrumbs';
import TheoryReader from '@/components/practice/TheoryReader';
import { categoryOfChapter, isPracticeCategory, practiceCategory, practicePath, pyTheoryPath, PY_THEORY_SUBJECT } from '@/lib/practice/categories';
import { loadPractice } from '@/lib/practice/load';
import { listPyTheory, pyTheory } from '@/lib/practice/pyTheory';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '이론 정리 | 배움 오솔길 — ClassFlow', robots: { index: false, follow: false } };

type Props = { params: Promise<{ category: string; n: string }> };

// 파이썬 기초 장 이론 쪽(PRAC-38). 장 첫 문제 앞에 읽는 한 쪽 정리. 채점·발자국·진도 숫자와 상관없다.
export default async function PyTheoryPage({ params }: Props) {
  const { category, n: raw } = await params;
  const n = Number(raw);
  if (!isPracticeCategory(category) || !Number.isInteger(n)) notFound();
  const t = pyTheory(n);
  if (!t || categoryOfChapter(t.chapter) !== category) notFound();
  const data = await loadPractice(pyTheoryPath(category, n));
  const list = data.items.filter((x) => x.category === category);
  const nav = list.map((x) => ({ id: x.id, title: x.title, source: x.source, chapter: x.chapter ?? null, locked: x.locked, ...(x.fix ? { mode: x.fix.mode } : {}) }));
  const open = list.filter((x) => !x.locked);
  const firstAt = open.findIndex((x) => x.source !== 'library' && x.chapter === t.chapter);
  const first = open[firstAt];
  const before = firstAt > 0 ? open[firstAt - 1] : undefined;
  return (
    <PracticeLayout
      trail={<PyTrail category={category} items={nav} userId={data.userId} trainDone={data.trainDone} />}
      nav={<PracticeNav category={category} items={nav} current={`theory/${n}`} userId={data.userId} trainDone={data.trainDone} theory={listPyTheory(category)} />}
      crumbs={<PracticeCrumbs group="코딩" subject={{ name: '파이썬 기초', href: '/practice' }} unit={practiceCategory(category).name} />}>
      <TheoryReader userId={data.userId} readKey={`${PY_THEORY_SUBJECT}:${n}`} title={t.title} unit={t.chapter} body={t.body}
        first={first ? { href: practicePath(category, first.id), title: first.title } : null}
        prev={before ? { href: practicePath(category, before.id), title: before.title } : null} />
    </PracticeLayout>
  );
}
