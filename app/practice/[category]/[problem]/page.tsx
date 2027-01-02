import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PyTrail } from '@/components/practice/Trail';
import PracticeNav from '@/components/practice/PracticeNav';
import PracticeSolver from '@/components/practice/PracticeSolver';
import BankFix from '@/components/practice/BankFix';
import PracticeLayout from '@/components/practice/PracticeLayout';
import PracticeCrumbs from '@/components/practice/PracticeCrumbs';
import { isPracticeCategory, practiceCategory, practicePath } from '@/lib/practice/categories';
import { loadPractice } from '@/lib/practice/load';
import { listPyTheory } from '@/lib/practice/pyTheory';
import { bankStatus } from '@/lib/practice/bankAward';
import { AccountProgressSync } from '@/components/practice/BankFootprints';
import { leftOf } from '@/lib/practice/reward';
import { earnMap, rewardFp } from '@/lib/practice/rewardSummary';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '문제 풀기 | 배움 오솔길 — ClassFlow', robots: { index: false, follow: false } };

type Props = { params: Promise<{ category: string; problem: string }> };

// 문제 풀이 탭(PRAC-01) 문제 하나 풀기: 1 빈칸 → 2 한 줄 → 3 전체. 정답은 보내지 않는다(채점·정답 보기는 서버 route).
export default async function PracticeProblemPage({ params }: Props) {
  const { category, problem } = await params;
  if (!isPracticeCategory(category)) notFound();
  const id = decodeURIComponent(problem);
  const statusP = bankStatus(); // 자격 확인과 함께 보낸다(PRAC-26)
  const data = await loadPractice(`/practice/${category}/${encodeURIComponent(id)}`);
  const list = data.items.filter((x) => x.category === category);
  const index = list.findIndex((x) => x.id === id);
  const item = list[index];
  if (!item || item.locked) notFound();
  // 정답 축하 치즈 기사 그림은 app/practice/layout.tsx가 한 번 보낸다(PRAC-27)
  // 자료실 문제도 발자국(PRAC-11): 훈련장 밖 문제는 practice_bank 함수로. 함수가 없으면 null(발자국 없이 지금처럼)
  const status = await statusP;
  // 문제마다 받을 발자국(PRAC-18): 훈련장은 train_progress, 자료실은 practice_bank_status.earn
  const earn = earnMap(status, data.trainDone);
  const fpAll = rewardFp(status, data.footprints);
  const rewards = Object.fromEntries(list.map((x) => [x.id, x.locked ? null : x.source === 'fix' ? leftOf('write', earn[x.id], fpAll, data.fixBonus) : leftOf('steps', earn[x.id], fpAll, x.source === 'train')]));
  // 코드 고치기(PRAC-48)는 단계가 하나라 계정 진도를 「푼 문제」 칸에 얹는다
  const fixIds = list.filter((x) => x.source === 'fix').map((x) => x.id);
  const link = (x: (typeof list)[number] | undefined) => (x ? { href: practicePath(category, x.id), title: x.title } : undefined);
  const near = (x: (typeof list)[number] | undefined) => (x ? { id: x.id, title: x.title } : undefined);
  // 왼쪽 목차(2026-12-14 사용자 「기존 훈련장처럼 사이드바에」): 같은 카테고리 문제를 장마다 묶어 보여 준다. 정답은 넣지 않는다
  const nav = list.map((x) => ({ id: x.id, title: x.title, source: x.source, chapter: x.chapter ?? null, locked: x.locked, ...(x.fix ? { mode: x.fix.mode } : {}) }));
  return (
    <PracticeLayout
      trail={<PyTrail category={category} items={nav} userId={data.userId} trainDone={data.trainDone} />}
      nav={<>
        {status && (item.source !== 'train' || fixIds.length > 0) && <AccountProgressSync userId={data.userId} done={status.done} single={fixIds} />}
        <PracticeNav category={category} items={nav} current={item.id} userId={data.userId} trainDone={data.trainDone} rewards={rewards} theory={listPyTheory(category)} />
      </>}
      crumbs={<PracticeCrumbs group="코딩" subject={{ name: '파이썬 기초', href: '/practice' }} unit={practiceCategory(category).name} />}>
      {item.source === 'fix' && item.fix ? (
        <BankFix key={`${data.userId}:${item.id}`} userId={data.userId} subjectName="파이썬 기초" remember={category} double={data.fixBonus}
          item={{ id: item.id, origin: item.fix.origin, subject: 'python', unit: item.chapter ?? '', kind: 'fix', mode: item.fix.mode, title: item.title, problem: item.fix.problem, ...(item.fix.level ? { level: item.fix.level } : {}), fix: { starter: item.starter, expected: item.expected } }}
          footprints={status && { today: status.today, cap: status.cap, bonus: status.bonus }} earn={earn[item.id]} prev={link(list[index - 1])} next={link(list[index + 1])} />
      ) : (
      <PracticeSolver key={`${data.userId}:${item.id}`} item={item} userId={data.userId} trainDone={data.trainDone[item.id] ?? []} earn={earn[item.id]}
      footprints={item.source === 'train' ? data.footprints : status && { today: status.today, cap: status.cap, bonus: status.bonus }}
      prev={near(list[index - 1])} next={near(list[index + 1])} />
      )}
    </PracticeLayout>
  );
}
