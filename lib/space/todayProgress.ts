// 존마다 오늘 미션을 얼마나 했는지(2026-12-22 사용자 「오늘치 퀴즈를 안 푼 게 있으면 5/6 이런 식으로」 · 「할 거리 쪽에다가 표시」
//   · 「강아지 퀴즈도 5명 거 풀었는지 6명 거 풀었는지 헷갈려」 · 「존마다 미션 완료 다 했는지 체크」).
// DB today_progress(yuco-store 202612220160, 골목 가게는 202612240030)가 센다. 할 거리 창을 열 때 · 스튜디오에 들어올 때 · 스튜디오 방 창을 닫을 때만 읽는다.
export const TODAY_KEYS = ['dogs', 'officeDogs', 'medievalDogs', 'fantasyDogs', 'golmokCats', 'visit', 'telepathy', 'pd', 'edit', 'booth', 'interview', 'manager', 'bakery', 'cafe', 'flower', 'book', 'food', 'garage', 'detective', 'puzzle'] as const;
export type TodayKey = (typeof TODAY_KEYS)[number];
export type TodayProgress = Partial<Record<TodayKey, { done: number; total: number }>>;
/** 아직 다 못 했으면 「1/3」, 다 했거나 모르면 null */
export const leftLabel = (t: TodayProgress | null, k: string) => {
  const v = t?.[k as TodayKey];
  return v && v.done < v.total ? `${v.done}/${v.total}` : null;
};
