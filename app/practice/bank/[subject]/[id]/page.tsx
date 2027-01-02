import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { BankTrail } from '@/components/practice/Trail';
import BankNav from '@/components/practice/BankNav';
import BankQuiz from '@/components/practice/BankQuiz';
import BankSolver from '@/components/practice/BankSolver';
import PracticeLayout from '@/components/practice/PracticeLayout';
import BankSteps from '@/components/practice/BankSteps';
import BankFix from '@/components/practice/BankFix';
import { bankItem, listBank, listTheory } from '@/lib/practice/bank';
import { bankUser } from '@/lib/practice/bankLoad';
import { bankStatus } from '@/lib/practice/bankAward';
import { AccountProgressSync } from '@/components/practice/BankFootprints';
import { isQuizKind, isSingleKind, bankPath, bankSubject, groupName, isBankId, MOVED_SUBJECTS, unitsOf } from '@/lib/practice/tree';
import PracticeCrumbs from '@/components/practice/PracticeCrumbs';
import { bankEarn, leftOf, rewardKind } from '@/lib/practice/reward';
import { loadSet, setPart } from '@/lib/practice/sets';
import { setQuery } from '@/lib/practice/setsModel';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '문제 풀기 | 배움 오솔길 — ClassFlow', robots: { index: false, follow: false } };

type Props = { params: Promise<{ subject: string; id: string }>; searchParams: Promise<{ set?: string }> };

// 문제은행(PRAC-08) 문제 하나: 객관식은 골라서 채점, 코드·서술 문제는 읽고 직접 푼 뒤 「정답 보기」. 정답은 처음에 보내지 않는다.
export default async function BankProblemPage({ params, searchParams }: Props) {
  const { subject, id } = await params;
  // 강의별 묶음(PRAC-40)으로 들어왔으면 목차·앞뒤 링크를 묶음 안(이 과목 몫)으로만. 묶음에 없는 문제면 과목 전체로
  const set = loadSet((await searchParams).set);
  const part = set ? setPart(set, subject) : null;
  const inSet = !!part?.items.some((x) => x.id === id);
  const q = inSet ? setQuery(set!.id) : '';
  if (MOVED_SUBJECTS[subject] && isBankId(id)) redirect(bankPath(MOVED_SUBJECTS[subject], id));
  const s = bankSubject(subject);
  if (!s || !isBankId(id)) notFound();
  const item = bankItem(id);
  if (!item || item.subject !== subject) notFound();
  const statusP = bankStatus(); // 자격 확인과 함께 보낸다(PRAC-26)
  const userId = await bankUser(`/practice/bank/${subject}/${id}${q}`);
  const list = inSet ? part!.items : listBank(subject);
  // 발자국(PRAC-11): 오늘 받은 수·한도와 계정 진도. DB 함수가 없으면 null(발자국 없이 지금처럼)
  const status = await statusP;
  const fp = status ? { today: status.today, cap: status.cap, bonus: status.bonus } : null;
  const index = list.findIndex((x) => x.id === id);
  // 문제마다 받을 발자국(PRAC-18): 상태는 DB, 숫자는 lib/practice/reward.ts
  const earn = bankEarn(status?.earn);
  const rewards = Object.fromEntries(list.map((x) => [x.id, leftOf(rewardKind(x.kind), earn[x.id], fp)]));
  const near = (x: (typeof list)[number] | undefined) => (x ? { id: x.id + q, title: x.title } : undefined);
  // 단원이 바뀌는 곳에서는 앞뒤 링크가 그 단원의 이론 쪽으로 이어진다(PRAC-19)
  const theory = inSet ? part!.theory : listTheory(subject);
  const unitTheory = (unit: string) => theory.find((t) => t.unit === unit);
  const prevT = list[index - 1]?.unit !== item.unit ? unitTheory(item.unit) : undefined;
  const nextT = list[index + 1] && list[index + 1].unit !== item.unit ? unitTheory(list[index + 1].unit) : undefined;
  const prevNear = prevT ? { id: `theory/${prevT.n}${q}`, title: `이론 정리: ${prevT.unit}` } : near(list[index - 1]);
  const nextNear = nextT ? { id: `theory/${nextT.n}${q}`, title: `이론 정리: ${nextT.unit}` } : near(list[index + 1]);
  return (
    <PracticeLayout
      trail={<BankTrail subject={subject} units={unitsOf(list)} userId={userId} theory={theory} />}
      nav={<>
        {status && <AccountProgressSync userId={userId} done={status.done} single={list.filter((x) => isSingleKind(x.kind)).map((x) => x.id)} />}
        <BankNav subject={subject} subjectName={s.name} groupName={groupName(s.group)} items={list} current={id} userId={userId} rewards={rewards} theory={theory} set={inSet ? { id: set!.id, title: set!.title, others: set!.subjects.filter((x) => x.id !== subject), units: new Set(set!.items.map((x) => `${x.subject}|${x.unit}`)).size, count: set!.items.length } : undefined} />
      </>}
      crumbs={<PracticeCrumbs group={groupName(s.group)} subject={{ name: s.name, href: bankPath(subject) }} unit={item.unit} />}>
      {item.kind === 'fix' && item.fix
        ? <BankFix key={`${userId}:${id}`} item={{ ...item, fix: item.fix }} subjectName={s.name} userId={userId} footprints={fp} earn={earn[id]} prev={prevNear && { href: bankPath(subject, prevNear.id), title: prevNear.title }} next={nextNear && { href: bankPath(subject, nextNear.id), title: nextNear.title }} />
        : item.steps
        ? <BankSteps key={`${userId}:${id}`} item={{ ...item, steps: item.steps }} subjectName={s.name} userId={userId} footprints={fp} earn={earn[id]} prev={prevNear} next={nextNear} />
        : isQuizKind(item.kind)
        ? <BankQuiz key={`${userId}:${id}`} item={item} subjectName={s.name} userId={userId} footprints={fp} earn={earn[id]} prev={prevNear} next={nextNear} />
        : <BankSolver key={`${userId}:${id}`} item={item} subjectName={s.name} userId={userId} prev={prevNear} next={nextNear} />}
    </PracticeLayout>
  );
}
