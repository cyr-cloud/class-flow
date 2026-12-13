import 'server-only';
import { redirect } from 'next/navigation';
import { checkGame } from '@/lib/auth/game';
import { readTrain } from '@/lib/space/train';
import { categoryOfChapter, type PracticeItem, type StageDone } from './categories';
import { listLibraryProblems } from './library';

// 문제 풀이 탭(PRAC-01) 화면용 자료. 로그인 회원만(비로그인은 로그인 화면으로).
// 훈련장 문제는 마을 입장 자격(관리자가 열어 둔 회원)이 있어야 DB 함수 train_list가 내준다 — DB는 그대로 두고,
// 자격이 있는 사람에게만 훈련장 문제를 섞어 보여 준다. 진도·발자국도 훈련장 그대로다.

export interface PracticeData {
  userId: string;
  items: PracticeItem[];
  /** 훈련장 문제의 진도(DB). 자료실 문제 진도는 브라우저(localStorage)에 있다 */
  trainDone: Record<string, (StageDone & { owed?: boolean })[]>;
  /** 훈련장 문제를 볼 수 있는가(마을 자격) */
  trainOpen: boolean;
  /** 훈련장 발자국 현황(오늘 받은 양 · 하루 한도 · 중세 캐릭터 2배) */
  footprints: { today: number; cap: number; bonus: boolean } | null;
}

export async function loadPractice(next: string): Promise<PracticeData> {
  const me = await checkGame();
  if (me.access === 'anonymous' || !me.userId) redirect('/login?next=' + encodeURIComponent(next));
  const library = listLibraryProblems();
  const train = me.open ? await readTrain() : null;
  const trainItems: PracticeItem[] = (train?.problems ?? []).map((p) => ({
    id: p.id, source: 'train', category: categoryOfChapter(p.chapter), chapter: p.chapter ?? null, title: p.title, story: p.story,
    blankCode: p.blankCode, blankCount: p.blankCount, lineCode: p.lineCode, starter: p.starter, expected: p.expected, locked: false,
  }));
  return {
    userId: me.userId,
    // 카테고리 안에서는 훈련장(장 순서) 다음에 자료실 실습
    items: [...trainItems, ...library],
    trainDone: Object.fromEntries((train?.problems ?? []).map((p) => [p.id, p.done.map((d) => ({ stage: d.stage, revealed: d.revealed, owed: d.owed }))])),
    trainOpen: !!train,
    footprints: train ? { today: train.today, cap: train.cap, bonus: train.bonus } : null,
  };
}
