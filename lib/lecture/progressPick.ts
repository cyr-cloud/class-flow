// 실습 진행 체크(CLS-58) 누르기 · 해제 (CLS-129, 2026-12-30 사용자 「체크 해제가 안되네?」).
// 보기 순서는 Step마다 [막힘, 끝] = [0, 1], [2, 3] … 이고 한 사람이 하나만 고른다(여기까지 했어요).

/** 누른 뒤 고른 것. 이미 고른 것을 다시 누르면 앞 Step을 끝낸 상태로 돌아가고, 첫 Step이면 아무것도 고르지 않은 상태가 된다 */
export function progressPick(mine: number[], choice: number): number[] {
  if (!mine.includes(choice)) return [choice];
  const step = Math.floor(choice / 2);
  return step > 0 ? [step * 2 - 1] : [];
}

/** 화면에 칠할 보기. 저장은 「여기까지」 하나지만 앞 Step도 끝낸 것이라 함께 켜 둔다 — 숫자(누적)와 맞춘다
    (CLS-132, 2026-12-30 수강생 「step 2를 누르면 step 1 버튼이 취소가 되네요」) */
export function progressShown(mine: number[]): number[] {
  if (mine.length === 0) return mine;
  const last = Math.max(...mine);
  const before = Array.from({ length: Math.floor(last / 2) }, (_, k) => k * 2 + 1);
  return [...before, last];
}
