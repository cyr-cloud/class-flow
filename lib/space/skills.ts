// 전설 캐릭터 전용 스킬(GAME-326, 2026-12-30 사용자 「전설 캐릭터에만 전용 스킬을 줄까?」, 질문지 「학생이 가진 6명 + 도화, 설화」).
// 보이는 재미만 준다: 발자국 · 점수 · 속도에는 아무 이득이 없다. 기다림 없이 다시 쓴다. 캐릭터 번호와 겹침을 막는 1초는 chat-server/space.mjs의 SKILL_CHARS · SKILL_REST와 같다(tests/skills.test.mjs)
export type SkillKind = 'solve' | 'stars' | 'soldout' | 'royal' | 'roses' | 'spotlight' | 'blade' | 'charm';
export interface Skill { kind: SkillKind; icon: string; name: string; how: string; /** 보이는 시간(ms) */ ms: number; /** 이 거리 안 사람에게도 효과가 보인다 */ near?: number; /** 쓴 사람에게 보이는 시간이 다르면 */ self?: number; /** 다른 사람에게는 이만큼 뒤에 걸린다(칼이 닿는 순간) */ delay?: number }
export const SKILLS: Readonly<Record<number, Skill>> = {
  14: { kind: 'solve', icon: '🕶️', name: '해결!', how: '「해결!」 도장을 찍고 가까운 사람까지 모두 선글라스를 써요', ms: 4000, near: 300 },
  15: { kind: 'stars', icon: '⭐', name: '오늘의 별점', how: '가까운 사람 머리 위에 별 다섯 개를 띄워요', ms: 4000, near: 300 },
  16: { kind: 'soldout', icon: '🎉', name: '완판!', how: '「완판!」 팻말을 들면 가까운 사람이 「샀어요!」 하고 외쳐요', ms: 4000, near: 300 },
  30: { kind: 'royal', icon: '👑', name: '왕의 행차', how: '15초 동안 가까운 사람이 왕관을 쓰고 내가 한 말을 따라 해요', ms: 15000, near: 300 },
  31: { kind: 'roses', icon: '🌹', name: '장미 길', how: '8초 동안 지나간 자리에 장미가 피고 가까운 사람은 화관을 써요', ms: 8000, near: 300 },
  32: { kind: 'spotlight', icon: '🎤', name: '무대 조명', how: '조명이 켜지고 가까운 사람이 모두 춤을 춰요', ms: 7000, near: 300 },
  116: { kind: 'blade', icon: '⚔️', name: '눈꽃 검', how: '칼을 휘두르면 가까운 사람의 눈이 X가 돼요', ms: 4200, self: 1900, near: 190, delay: 450 },
  117: { kind: 'charm', icon: '💘', name: '구미호의 매력', how: '다가가기만 해도 상대의 눈이 하트가 돼요', ms: 4500, near: 320 },
};
/** 스킬 동작 그림(네 장면)이 보이는 시간. 효과가 더 길어도 동작이 끝나면 바로 걸을 수 있다 */
export const CAST_MS = 1700;
export const SKILL_REST = 1_000;
/** 도화는 누르지 않아도 이만큼 다가가면 상대의 눈이 하트가 된다. 같은 사람에게는 1분에 한 번 */
export const CHARM_NEAR = 170, CHARM_AGAIN = 60_000, CHARM_MS = 3500;
/** 가까운 사람에게 거는 효과는 여덟 명까지(휴대폰이 느려지지 않게) */
export const NEAR_MAX = 8;
/** 눈에 씌우는 꾸미기 글자(lib/space/decoList.ts encodeDeco 모양). 얼굴 꾸미기와 같은 길로 그려 눈 자리를 따라간다 */
export const EYES_OF: Partial<Record<SkillKind, string>> = { solve: 'sunglass:0:2:225:0', blade: 'fx-x:-50:0:80:0,fx-x:50:0:80:0', roses: 'hat-flower:0:-150:240:0', charm: 'heart:-50:0:74:0,heart:50:0:74:0' };

/** 스킬을 쓴 사람도 같이 쓰는 것. 나머지는 걸린 사람에게만 보인다 */
export const wearsFx = (kind: SkillKind, from: boolean) => !!EYES_OF[kind] && (!from || kind === 'solve');
/** 왕의 말을 따라 하는 말풍선. 그 사람이 직접 한 말이 아니라는 표시로 왕관을 붙인다 */
export const echoOf = (text: string) => `👑 ${text.length > 40 ? `${text.slice(0, 40)}…` : text}`;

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
