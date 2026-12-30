// 실습 진행 체크(CLS-58) 누르기 · 해제 (CLS-129, 2026-12-30 사용자 「체크 해제가 안되네?」).
// 보기 순서는 Step마다 [막힘, 끝] = [0, 1], [2, 3] … 이고 한 사람이 하나만 고른다(여기까지 했어요).

/** 누른 뒤 고른 것. 이미 고른 것을 다시 누르면 앞 Step을 끝낸 상태로 돌아가고, 첫 Step이면 아무것도 고르지 않은 상태가 된다 */
export function progressPick(mine: number[], choice: number): number[] {
  if (!mine.includes(choice)) return [choice];
  const step = Math.floor(choice / 2);
  return step > 0 ? [step * 2 - 1] : [];
}
