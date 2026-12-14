import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import BankNav from '@/components/practice/BankNav';
import BankQuiz from '@/components/practice/BankQuiz';
import BankSolver from '@/components/practice/BankSolver';
import BankSteps from '@/components/practice/BankSteps';
import { bankItem, listBank } from '@/lib/practice/bank';
import { bankUser } from '@/lib/practice/bankLoad';
import { bankStatus } from '@/lib/practice/bankAward';
import { AccountProgressSync } from '@/components/practice/BankFootprints';
import { bankPath, bankSubject, groupName, isBankId, MOVED_SUBJECTS } from '@/lib/practice/tree';
import PracticeCrumbs from '@/components/practice/PracticeCrumbs';
import { bankEarn, leftOf } from '@/lib/practice/reward';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '문제 풀기 · 빈칸 놀이터 — ClassFlow', robots: { index: false, follow: false } };

type Props = { params: Promise<{ subject: string; id: string }> };

// 문제은행(PRAC-08) 문제 하나: 객관식은 골라서 채점, 코드·서술 문제는 읽고 직접 푼 뒤 「정답 보기」. 정답은 처음에 보내지 않는다.
export default async function BankProblemPage({ params }: Props) {
  const { subject, id } = await params;
  if (MOVED_SUBJECTS[subject] && isBankId(id)) redirect(bankPath(MOVED_SUBJECTS[subject], id));
  const s = bankSubject(subject);
  if (!s || !isBankId(id)) notFound();
  const item = bankItem(id);
  if (!item || item.subject !== subject) notFound();
  const userId = await bankUser(`/practice/bank/${subject}/${id}`);
  const list = listBank(subject);
  // 발자국(PRAC-11): 오늘 받은 수·한도와 계정 진도. DB 함수가 없으면 null(발자국 없이 지금처럼)
  const status = await bankStatus();
  const fp = status ? { today: status.today, cap: status.cap, bonus: status.bonus } : null;
  const index = list.findIndex((x) => x.id === id);
  // 문제마다 받을 발자국(PRAC-18): 상태는 DB, 숫자는 lib/practice/reward.ts
  const earn = bankEarn(status?.earn);
  const rewards = Object.fromEntries(list.map((x) => [x.id, leftOf(x.kind === 'steps' ? 'steps' : 'single', earn[x.id], fp)]));
  const near = (x: (typeof list)[number] | undefined) => (x ? { id: x.id, title: x.title } : undefined);
  return (
    <div className="mx-auto grid max-w-7xl gap-2 px-4 lg:grid-cols-[260px_minmax(0,1fr)] lg:items-start">
      {status && <AccountProgressSync userId={userId} done={status.done} single={list.filter((x) => x.kind === 'pick' || x.kind === 'fill').map((x) => x.id)} />}
      <BankNav subject={subject} subjectName={s.name} groupName={groupName(s.group)} items={list} current={id} userId={userId} rewards={rewards} />
      <div className="min-w-0">
      <PracticeCrumbs group={groupName(s.group)} subject={{ name: s.name, href: bankPath(subject) }} unit={item.unit} />
      {item.steps
        ? <BankSteps key={`${userId}:${id}`} item={{ ...item, steps: item.steps }} subjectName={s.name} userId={userId} footprints={fp} earn={earn[id]} prev={near(list[index - 1])} next={near(list[index + 1])} />
        : item.kind === 'pick' || item.kind === 'fill'
        ? <BankQuiz key={`${userId}:${id}`} item={item} subjectName={s.name} userId={userId} footprints={fp} earn={earn[id]} prev={near(list[index - 1])} next={near(list[index + 1])} />
        : <BankSolver key={`${userId}:${id}`} item={item} subjectName={s.name} userId={userId} prev={near(list[index - 1])} next={near(list[index + 1])} />}
      </div>
    </div>
  );
}
