import type { Metadata } from 'next';
import { PracticeHome } from '@/components/practice/PracticeBrowse';
import { loadPractice } from '@/lib/practice/load';
import { bankIdsBySubject, listBank, listTheory } from '@/lib/practice/bank';
import { unitsOf } from '@/lib/practice/tree';
import { listMistakes } from '@/lib/practice/mistakes';
import { buildMistakeNote } from '@/lib/practice/mistakeNote';
import { bankStatus } from '@/lib/practice/bankAward';
import { earnMap, rewardFp, rewardSummary } from '@/lib/practice/rewardSummary';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: '배움 오솔길 — ClassFlow', robots: { index: false, follow: false } };

// 문제 풀이 탭(PRAC-01, 2026-12-13). 마을 밖에서 파이썬 문제를 카테고리별로 3단계로 푼다. 로그인 회원만.
// PRAC-08(2026-12-14): 첫 화면을 대분류 → 과목 트리로. 파이썬 밖 과목은 문제은행(id 목록만 보낸다, 정답 없음).
export default async function PracticePage() {
  // 오답·발자국 현황도 자격 확인과 함께 보낸다(PRAC-26). 둘 다 실패하면 null이라 비로그인에서도 안전하다
  const rowsP = listMistakes();
  const statusP = bankStatus();
  const data = await loadPractice('/practice');
  const [rows, status] = await Promise.all([rowsP, statusP]);
  // 과목·카테고리마다 남은 발자국(PRAC-18)
  const rewards = rewardSummary(data.items, earnMap(status, data.trainDone), rewardFp(status, data.footprints), data.fixBonus);
  const mistakes = rows ? buildMistakeNote(rows, data.items).openCount : null;
  const items = data.items.map(({ id, source, category, chapter, title, locked }) => ({ id, source, category, chapter, title, locked }));
  const bankIds = bankIdsBySubject();
  // 오솔길 진도(PRAC-21): 문제은행 과목마다 단원 묶음(id·제목만, 정답 없음)
  const bankUnits = Object.fromEntries(Object.keys(bankIds).map((s) => [s, unitsOf(listBank(s))]));
  const bankTheory = Object.fromEntries(Object.keys(bankIds).map((s) => [s, listTheory(s)]));
  return <PracticeHome items={items} userId={data.userId} trainDone={data.trainDone} trainOpen={data.trainOpen} bankIds={bankIds} bankUnits={bankUnits} bankTheory={bankTheory} mistakes={mistakes} rewards={rewards} />;
}
