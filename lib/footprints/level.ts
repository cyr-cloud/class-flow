// 레벨과 발자국 (GAME-38). 레벨은 공부로 얻은 발자국 합계(= 경험치)로 정해지고 써도 내려가지 않는다.
// 화면에서는 「경험치」와 「발자국(쓸 수 있는 것)」을 나눠 보여 준다(2026-12-02 사용자 결정): 발자국을 써도 경험치 막대는 그대로다.
// 칸 하나를 지날 때마다 1 오르고, 레벨마다 붙은 캐릭터를 받는다. 최고 Lv.146(2026-12-14 사용자 「146까지 늘려」: 뒤쪽 컬렉션을 앞 컬렉션 기본 뒤로, GAME-185).
// 구간은 15 + 1.5×(레벨-1)을 5 단위로 반올림해 레벨마다 늘어난다(2026-12-09 사용자 「경험치 구간이 레벨 오를수록 늘어나야」, GAME-138).
// DB my_level()의 배열과 같아야 한다(202612090002_level_curve.sql). 경험치에는 길드 의뢰(quest)도 들어간다.
export const LEVEL_STEPS = [
  15, 30, 50, 70, 90, 115, 140, 165, 190, 220, 250, 280, 315, 350, 385, 425, 465, 505, 545, 590, 635, 680, 730, 780, 830, 885, 940, 995, 1050, 1110, 1170, 1230, 1295, 1360, 1425, 1495, 1565, 1635, 1705, 1780, 1855, 1930, 2010, 2090, 2170, 2255, 2340, 2425, 2510, 2600, 2690, 2780, 2875, 2970, 3065, 3165, 3265, 3365, 3465, 3570, 3675, 3780, 3890, 4000, 4110, 4225, 4340, 4455, 4570, 4690, 4810, 4930, 5055, 5180, 5305, 5435, 5565, 5695, 5825, 5960, 6095, 6230, 6370, 6510, 6650, 6795, 6940, 7085, 7230, 7380, 7530, 7680, 7835, 7990, 8145, 8305, 8465, 8625, 8785, 8950, 9115, 9280, 9450, 9620, 9790, 9965, 10140, 10315, 10490, 10670, 10850, 11030, 11215, 11400, 11585, 11775, 11965, 12155, 12345, 12540, 12735, 12930, 13130, 13330, 13530, 13735, 13940, 14145, 14350, 14560, 14770, 14980, 15195, 15410, 15625, 15845, 16065, 16285, 16505, 16730, 16955, 17180, 17410, 17640, 17870,
];

/** 이번 달 마을 출석(GAME-51). bonus: 도장 7개 선물 · full: 개근 선물 · size: 그달의 날 수 · days: 찍힌 날 */
export interface Visit { first: boolean; gained: number; bonus: number; full: number; today: string; size: number; days: number[] }
export interface Footprints { earned: number; balance: number }
export interface Level { level: number; /** 다음 레벨까지 남은 경험치. 끝이면 0 */ left: number; /** 지금 칸에서 온 만큼 0~1 */ progress: number; /** 이번 레벨에서 쌓은 경험치 / 다음 레벨까지 필요한 경험치(끝이면 0/0) */ exp: number; need: number }

export function levelOf(earned: number): Level {
  const n = LEVEL_STEPS.filter((s) => s <= earned).length, next = LEVEL_STEPS[n], before = n ? LEVEL_STEPS[n - 1] : 0;
  return next === undefined
    ? { level: n + 1, left: 0, progress: 1, exp: 0, need: 0 }
    : { level: n + 1, left: next - earned, progress: (earned - before) / (next - before), exp: earned - before, need: next - before };
}

/** 발자국 내역에 보일 이름 */
const LABELS: Record<string, [string, string, string?]> = {
  class: ['🏫', '수업 참여'],
  quiz: ['🐶', '강아지 퀴즈 정답'], visit: ['📅', '마을 출석'], visit7: ['🎁', '출석 도장 7개 선물'], visit_month: ['🏅', '한 달 개근 선물'],
  duel: ['⚔️', '퀴즈 대결 승리', '퀴즈 대결 패배'], catch: ['✨', '꼬마 AI 잡기'], gift: ['💝', '선물 받음', '선물 보냄'], coupon: ['🎁', '초대 선물'], xmasbox: ['🎁', '크리스마스 선물상자'], shop: ['🛍️', '발자국 상점', '발자국 상점에서 삼'], mvp: ['🏆', '이달의 MVP 선물'], level: ['🎖️', '레벨 보상(가진 캐릭터 대신)'], quest: ['📜', '작전본부 의뢰 보상'], telepathy: ['🔮', '팀 텔레파시'], cave: ['🪨', '동굴 보스 처치'],
};
export function footprintLabel(kind: string, amount: number): { icon: string; name: string } {
  const [icon, plus, minus] = LABELS[kind] ?? ['🐾', '발자국 받음', '발자국 사용'];
  return { icon, name: amount < 0 ? minus ?? '발자국 사용' : plus };
}
