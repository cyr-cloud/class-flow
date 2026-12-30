// 전설 캐릭터 전용 스킬(GAME-326, 2026-12-30 사용자 「전설 캐릭터에만 전용 스킬을 줄까?」, 질문지 「학생이 가진 6명 + 도화, 설화」).
// 보이는 재미만 준다: 발자국 · 점수 · 속도에는 아무 이득이 없다. 쓸 수 있는 캐릭터 번호와 쉬는 시간은 chat-server/space.mjs의 SKILL_CHARS · SKILL_REST와 같다(tests/skills.test.mjs)
export type SkillKind = 'solve' | 'stars' | 'soldout' | 'royal' | 'roses' | 'spotlight' | 'blade' | 'charm';
export interface Skill { kind: SkillKind; icon: string; name: string; how: string; /** 보이는 시간(ms) */ ms: number; /** 이 거리 안 사람에게도 효과가 보인다 */ near?: number }
export const SKILLS: Readonly<Record<number, Skill>> = {
  14: { kind: 'solve', icon: '🕶️', name: '해결!', how: '선글라스를 쓰고 「해결!」 도장을 찍어요', ms: 3200 },
  15: { kind: 'stars', icon: '⭐', name: '오늘의 별점', how: '가까운 사람 머리 위에 별 다섯 개를 띄워요', ms: 4000, near: 300 },
  16: { kind: 'soldout', icon: '🎉', name: '완판!', how: '「완판!」 팻말을 들고 색종이를 터뜨려요', ms: 3600 },
  30: { kind: 'royal', icon: '👑', name: '왕의 행차', how: '레드카펫을 깔고 가까운 사람에게 작은 왕관을 씌워요', ms: 6000, near: 300 },
  31: { kind: 'roses', icon: '🌹', name: '장미 길', how: '8초 동안 지나간 자리에 장미가 피어요', ms: 8000 },
  32: { kind: 'spotlight', icon: '🎤', name: '무대 조명', how: '조명이 켜지고 별빛이 쏟아져요. 춤추면서 쓰면 더 멋져요', ms: 7000 },
  116: { kind: 'blade', icon: '⚔️', name: '눈꽃 검', how: '칼을 크게 휘둘러 눈꽃을 흩날려요. 사람은 맞지 않아요', ms: 2100 },
  117: { kind: 'charm', icon: '💘', name: '구미호의 매력', how: '다가가기만 해도 상대의 눈이 하트가 돼요', ms: 4500, near: 320 },
};
export const SKILL_REST = 20_000;
/** 도화는 누르지 않아도 이만큼 다가가면 상대의 눈이 하트가 된다. 같은 사람에게는 1분에 한 번 */
export const CHARM_NEAR = 170, CHARM_AGAIN = 60_000, CHARM_MS = 3500;
/** 가까운 사람에게 거는 효과는 여덟 명까지(휴대폰이 느려지지 않게) */
export const NEAR_MAX = 8;
/** 눈에 씌우는 꾸미기 글자(lib/space/decoList.ts encodeDeco 모양). 얼굴 꾸미기와 같은 길로 그려 눈 자리를 따라간다 */
export const EYES_OF: Partial<Record<SkillKind, string>> = { solve: 'sunglass:0:2:225:0', charm: 'heart:-50:0:74:0,heart:50:0:74:0' };

interface Spot { pid: string; x: number; y: number }
export const nearOf = <T extends Spot>(me: Spot, all: readonly T[], reach: number): T[] =>
  all.filter((p) => p.pid !== me.pid && Math.hypot(p.x - me.x, p.y - me.y) <= reach)
    .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, NEAR_MAX);

/** 구미호가 다가간 사람들. last는 「구미호>상대」마다 마지막으로 반한 시간이고 여기서 고쳐 쓴다 */
export function charmed(foxes: readonly Spot[], all: readonly Spot[], last: Map<string, number>, t: number): string[] {
  const hit = new Set<string>();
  for (const f of foxes) for (const p of nearOf(f, all, CHARM_NEAR)) {
    const k = `${f.pid}>${p.pid}`;
    if (t - (last.get(k) ?? -Infinity) < CHARM_AGAIN) continue;
    last.set(k, t); hit.add(p.pid);
  }
  return [...hit];
}
