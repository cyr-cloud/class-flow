import 'server-only';
import { redirect } from 'next/navigation';
import { checkGame } from '@/lib/auth/game';
import { readPracticeTrain } from './train';
import { categoryOfChapter, weaveFix, type PracticeItem, type StageDone } from './categories';
import { listLibraryProblems } from './library';
import { listPyFix, PY_FIX_BONUS } from './bank';

// 문제 풀이 탭(PRAC-01) 화면용 자료. 로그인 회원만(비로그인은 로그인 화면으로).
// 로그인 회원용 RPC로 훈련장 문제와 본인 진도를 읽는다. DB 미적용 때만 기존 마을 권한으로 동작한다.

export interface PracticeData {
  userId: string;
  items: PracticeItem[];
  /** 훈련장 문제의 진도(DB). 자료실 문제 진도는 브라우저(localStorage)에 있다 */
  trainDone: Record<string, (StageDone & { owed?: boolean })[]>;
  /** 훈련장 문제를 불러왔는가 */
  trainOpen: boolean;
  /** 훈련장 발자국 현황(오늘 받은 양 · 하루 한도 · 중세 캐릭터 2배) */
  footprints: { today: number; cap: number; bonus: boolean } | null;
  /** 코드 고치기 문제에 중세 캐릭터 2배가 붙는가(DB에 2배 SQL을 적용한 뒤에만 true) */
  fixBonus: boolean;
}

export async function loadPractice(next: string): Promise<PracticeData> {
  // 자격 확인과 훈련장 목록을 한꺼번에 보낸다(PRAC-26). 예전에는 차례로 기다려 DB 왕복이 한 번 더 들었다.
  // 비로그인이면 목록 요청은 실패하는데, 로그인 화면으로 보내기 전에 버려지므로 잡아 둔다.
  const meP = checkGame();
  const trainP = readPracticeTrain(meP.then((m) => m.open));
  trainP.catch(() => {});
  const me = await meP;
  if (me.access === 'anonymous' || !me.userId) redirect('/login?next=' + encodeURIComponent(next));
  const library = listLibraryProblems();
  const train = await trainP;
  const trainItems: PracticeItem[] = (train?.problems ?? []).map((p) => ({
    id: p.id, source: 'train', category: categoryOfChapter(p.chapter), chapter: p.chapter ?? null, title: p.title, story: p.story,
    blankCode: p.blankCode, blankCount: p.blankCount, lineCode: p.lineCode, starter: p.starter, expected: p.expected, locked: false,
  }));
  const fixItems: PracticeItem[] = listPyFix().map((f) => ({
    id: f.id, source: 'fix', category: categoryOfChapter(f.chapter), chapter: f.chapter, title: f.title, story: '',
    blankCode: '', blankCount: 0, lineCode: '', starter: f.starter, expected: f.expected, locked: false,
    fix: { mode: f.mode, problem: f.problem, origin: f.origin, ...(f.level ? { level: f.level } : {}) },
  }));
  return {
    userId: me.userId,
    // 카테고리 안에서는 훈련장(장 순서, 장마다 따라 치기 다음에 코드 고치기) 다음에 자료실 실습
    items: [...weaveFix(trainItems, fixItems), ...library],
    fixBonus: PY_FIX_BONUS,
    trainDone: Object.fromEntries((train?.problems ?? []).map((p) => [p.id, p.done.map((d) => ({ stage: d.stage, revealed: d.revealed, owed: d.owed }))])),
    trainOpen: !!train,
    footprints: train && train.cap > 0 ? { today: train.today, cap: train.cap, bonus: train.bonus } : null,
  };
}
