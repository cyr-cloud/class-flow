// 레벨과 발자국 (GAME-38). 레벨은 공부로 얻은 발자국 합계로 정해지고 써도 내려가지 않는다.
// 칸은 캐릭터 조건표 v3의 발자국 값이다(2026-12-01 안). 칸을 하나 지날 때마다 1 오른다.
export const LEVEL_STEPS = [
  15, 35, 60, 90, 125, 165, 210, 270, 315, 335, 360, 375, 390, 425, 445, 465, 485, 510, 535, 560, 570, 615, 635, 650, 660, 675, 690, 710, 725, 745, 765, 785, 795,
  810, 835, 860, 870, 915, 935, 950, 960, 975, 990, 1010, 1025, 1045, 1065, 1085, 1095, 1110, 1135, 1160, 1170, 1215, 1235, 1250, 1260, 1275, 1290, 1310, 1325, 1345,
  1365, 1385, 1395, 1410, 1435, 1460, 1470, 1515, 1535, 1550, 1560, 1575, 1590, 1610, 1625, 1645, 1665, 1685, 1695, 1710, 1735, 1760, 1770, 1850, 1875, 1910, 1945,
  1985, 1995, 2035, 2150, 2210, 2295,
];

/** 이번 달 마을 출석(GAME-51). bonus: 도장 7개 선물 · full: 개근 선물 · size: 그달의 날 수 · days: 찍힌 날 */
export interface Visit { first: boolean; gained: number; bonus: number; full: number; today: string; size: number; days: number[] }
export interface Footprints { earned: number; balance: number }
export interface Level { level: number; /** 다음 레벨까지 남은 발자국. 끝이면 0 */ left: number; /** 지금 칸에서 온 만큼 0~1 */ progress: number }

export function levelOf(earned: number): Level {
  const n = LEVEL_STEPS.filter((s) => s <= earned).length, next = LEVEL_STEPS[n], before = n ? LEVEL_STEPS[n - 1] : 0;
  return { level: n + 1, left: next === undefined ? 0 : next - earned, progress: next === undefined ? 1 : (earned - before) / (next - before) };
}
