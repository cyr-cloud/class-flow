// 희귀 캐릭터의 스킬(GAME-333, 2026-12-30 사용자 「희귀캐릭터도 스킬 주되, 가장 가까운 한사람한테만 영향 미치게」): one이 붙은 것. 누구에게 걸리는지는 마을 서버가 정한다
// 전설 캐릭터 전용 스킬(GAME-326, 2026-12-30 사용자 「전설 캐릭터에만 전용 스킬을 줄까?」, 질문지 「학생이 가진 6명 + 도화, 설화」).
// 보이는 재미만 준다: 발자국 · 점수 · 속도에는 아무 이득이 없다. 기다림 없이 다시 쓴다. 캐릭터 번호와 겹침을 막는 1초는 chat-server/space.mjs의 SKILL_CHARS · SKILL_REST와 같다(tests/skills.test.mjs)
export type SkillKind = 'solve' | 'stars' | 'soldout' | 'royal' | 'roses' | 'spotlight' | 'blade' | 'charm'
  | 'frog' | 'fire' | 'fortune' | 'film' | 'story' | 'wave' | 'alibi' | 'sepia' | 'shop' | 'float' | 'halo' | 'aurora' | 'bow' | 'starlight' | 'quake'
  | 'shield' | 'praise' | 'like' | 'cheer' | 'reboot' | 'waltz' | 'wish' | 'nose' | 'secret' | 'portrait';
export interface Skill { kind: SkillKind; icon: string; name: string; how: string; /** 보이는 시간(ms) */ ms: number; /** 이 거리 안 사람에게도 효과가 보인다 */ near?: number; /** 몇 명까지 걸리는지(없으면 NEAR_MAX) */ max?: number; /** 땅과 화면 전체에 펼쳐진다 */ wide?: boolean; /** 희귀: 가장 가까운 한 사람에게만 */ one?: boolean; /** 쓴 사람에게 보이는 시간이 다르면 */ self?: number; /** 다른 사람에게는 이만큼 뒤에 걸린다(칼이 닿는 순간) */ delay?: number }
export const SKILLS: Readonly<Record<number, Skill>> = {
  9: { kind: 'shield', icon: '🛡️', name: '철벽 방화벽', how: '가장 가까운 한 사람을 푸른 보호막으로 감싸요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  10: { kind: 'praise', icon: '💮', name: '참 잘했어요', how: '가장 가까운 한 사람에게 칭찬 도장을 찍어 줘요', ms: 4500, near: 200, max: 1, one: true, delay: 700 },
  11: { kind: 'like', icon: '👍', name: '좋아요 폭탄', how: '가장 가까운 한 사람에게 하트와 엄지가 쏟아져요', ms: 4500, near: 200, max: 1, one: true, delay: 700 },
  12: { kind: 'cheer', icon: '💌', name: '다정한 한마디', how: '가장 가까운 한 사람에게 응원 쪽지를 띄워요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
  13: { kind: 'reboot', icon: '🔄', name: '재부팅', how: '가장 가까운 한 사람이 잠깐 멈췄다가 다시 켜져요', ms: 4600, near: 200, max: 1, one: true, delay: 700 },
  14: { kind: 'solve', icon: '🕶️', name: '해결!', how: '「해결!」 도장을 찍고 가까운 사람까지 모두 선글라스를 써요', ms: 4000, near: 300 },
  15: { kind: 'stars', icon: '⭐', name: '오늘의 별점', how: '가까운 사람 머리 위에 별 다섯 개를 띄워요', ms: 4000, near: 300 },
  16: { kind: 'soldout', icon: '🎉', name: '완판!', how: '「완판!」 팻말을 들면 가까운 사람이 「샀어요!」 하고 외쳐요', ms: 4000, near: 300 },
  25: { kind: 'waltz', icon: '💃', name: '한 곡 추실까요', how: '가장 가까운 한 사람과 둘이 함께 춤을 춰요', ms: 7000, near: 200, max: 1, one: true, delay: 700 },
  26: { kind: 'wish', icon: '🌠', name: '소원 별', how: '가장 가까운 한 사람에게 별똥별이 내려와 반짝여요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  27: { kind: 'nose', icon: '🤡', name: '빨간 코', how: '가장 가까운 한 사람이 광대 코를 달고 한 바퀴 돌아요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  28: { kind: 'secret', icon: '🤫', name: '비밀 귓속말', how: '가장 가까운 한 사람이 비밀을 듣고 깜짝 놀라요', ms: 4500, near: 200, max: 1, one: true, delay: 700 },
  29: { kind: 'portrait', icon: '🖼️', name: '초상화', how: '가장 가까운 한 사람이 금빛 액자 속 그림이 돼요', ms: 5500, near: 200, max: 1, one: true, delay: 700 },
  30: { kind: 'royal', icon: '👑', name: '왕의 행차', how: '15초 동안 가까운 사람이 왕관을 쓰고 내가 한 말을 따라 해요', ms: 15000, near: 300 },
  31: { kind: 'roses', icon: '🌹', name: '장미 길', how: '8초 동안 지나간 자리에 장미가 피고 가까운 사람은 화관을 써요', ms: 8000, near: 300 },
  32: { kind: 'spotlight', icon: '🎤', name: '무대 조명', how: '조명이 켜지고 가까운 사람이 모두 춤을 춰요', ms: 7000, near: 300 },
  46: { kind: 'frog', icon: '🐸', name: '개구리 마법', how: '지팡이를 휘두르면 가까운 사람이 개구리가 돼요', ms: 5000, near: 300, delay: 700 },
  47: { kind: 'fire', icon: '🔥', name: '용의 불꽃', how: '친구 용이 날아와 불을 뿜으면 가까운 사람이 「앗 뜨거!」 하고 뛰어요', ms: 4000, self: 3000, near: 260, delay: 950 },
  48: { kind: 'fortune', icon: '🔮', name: '오늘의 예언', how: '가까운 사람 머리 위에 엉뚱한 예언이 떠요', ms: 6000, near: 300, delay: 600 },
  62: { kind: 'film', icon: '🎬', name: '레디, 액션!', how: '슬레이트를 치면 가까운 사람이 흑백 영화 속으로 들어가요', ms: 6000, near: 320, delay: 700 },
  63: { kind: 'story', icon: '📖', name: '이야기 속으로', how: '가까운 사람에게 이야기 속 배역을 줘요', ms: 6000, near: 300, delay: 600 },
  64: { kind: 'wave', icon: '👏', name: '파도타기', how: '신호를 주면 가까운 사람이 차례로 뛰어올라요', ms: 4500, near: 340, delay: 700 },
  78: { kind: 'alibi', icon: '🔍', name: '범인은 이 안에', how: '돋보기를 들면 가까운 사람이 저마다 변명해요', ms: 5000, near: 300, delay: 700 },
  79: { kind: 'sepia', icon: '🏮', name: '옛날 사진', how: '등불을 비추면 가까운 사람이 옛날 사진처럼 바뀌어요', ms: 6000, near: 300, delay: 700 },
  80: { kind: 'shop', icon: '✂️', name: '가게 열기', how: '가까운 사람 머리 위에 그 사람 이름의 가게 간판이 걸려요', ms: 6000, near: 300, delay: 700 },
  94: { kind: 'float', icon: '🚀', name: '무중력', how: '가까운 사람이 둥둥 떠올라요', ms: 6000, near: 320, delay: 700 },
  95: { kind: 'halo', icon: '🕊️', name: '평화의 고리', how: '가까운 사람 머리 위에 빛나는 고리가 떠요', ms: 6000, near: 320, delay: 600 },
  96: { kind: 'aurora', icon: '🌌', name: '오로라', how: '오로라가 흐르고 가까운 사람의 몸에서 오로라 빛이 나요', ms: 7000, near: 320, delay: 600 },
  // 유니크(GAME-332): 유코와 테리만. 땅과 화면 전체에 펼쳐지고 멀리 있는 사람에게까지 걸린다
  97: { kind: 'starlight', icon: '🌟', name: '태초의 별빛', how: '마을에 거대한 별자리 진이 펼쳐지고 별과 코드가 쏟아져요. 멀리 있는 사람까지 머리에 전구가 켜져요', ms: 7000, near: 1200, max: 24, wide: true, delay: 700 },
  101: { kind: 'quake', icon: '💪', name: '천하장사', how: '땅을 내리치면 충격파가 퍼지고 번개가 쳐요. 멀리 있는 사람까지 모두 튀어 올라요', ms: 4400, near: 1200, max: 24, wide: true, delay: 800 },
  115: { kind: 'bow', icon: '🌙', name: '세자 저하 납시오', how: '등불이 떠오르고 가까운 사람이 허리 숙여 인사해요', ms: 5000, near: 320, delay: 600 },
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
export const EYES_OF: Partial<Record<SkillKind, string>> = { solve: 'sunglass:0:2:225:0', blade: 'fx-x:-50:0:80:0,fx-x:50:0:80:0', roses: 'hat-flower:0:-150:240:0', charm: 'heart:-50:0:74:0,heart:50:0:74:0', frog: 'hat-frog:0:-140:240:0', fire: 'fx-soot:0:26:190:0,fx-burnt:0:-150:225:0', sepia: 'monocle:55:18:110:0,stache-curl:0:34:100:0', nose: 'nose-clown:0:20:60:0' };
/** 걸린 사람의 몸에 씌우는 효과(색, 움직임). SpaceRoom.module.css의 data-fx */
export const BODY_FX: readonly SkillKind[] = ['spotlight', 'frog', 'fire', 'film', 'wave', 'sepia', 'float', 'aurora', 'bow', 'quake', 'reboot', 'waltz', 'wish', 'nose', 'secret', 'portrait'];
/** 쓴 사람 머리 위 팻말과 둘레에 떠오르는 것 */
export const SIGNS: Partial<Record<SkillKind, readonly [text: string, emit: string]>> = {
  frog: ['개구리가 되어라!', '✨'], fortune: ['오늘의 예언', '🔮'], film: ['레디, 액션!', '🎬'], story: ['옛날 옛적에', '📖'], wave: ['다 같이!', '👏'],
  alibi: ['범인은 이 안에 있다!', '👣'], sepia: ['그때 그 시절', '🏮'], shop: ['가게 열어요!', '🎊'], float: ['중력 끄기!', '🚀'], halo: ['우리 친구해요', '🕊️'], bow: ['세자 저하 납시오!', '🏮'],
  shield: ['방화벽 켜기!', '🔒'], praise: ['참 잘했어요!', '💮'], like: ['좋아요 꾹!', '👍'], cheer: ['한마디 적었어요', '✏️'], reboot: ['재부팅!', '⚡'],
  waltz: ['한 곡 추실까요?', '🎵'], wish: ['소원을 빌어요', '⭐'], nose: ['짠!', '🎈'], secret: ['쉿!', '🤫'], portrait: ['잠깐, 그대로!', '🎨'],
};
/** 걸린 사람이 하는 말. 그 사람이 쓴 채팅이 아니라 효과라서 말풍선 모양이 다르고 대화 기록에도 남지 않는다 */
const SAYS: Partial<Record<SkillKind, readonly string[]>> = {
  frog: ['개굴!', '개굴개굴!', '개굴?'], fire: ['앗 뜨거!', '물! 물!', '바삭해졌어요!'], wave: ['와아!'], float: ['둥둥', '어어?', '내려 주세요!'], halo: ['친구해요!', '평화!'], bow: ['저하!', '문안 올립니다', '만수무강하소서'],
  fortune: ['오늘 양말이 짝짝이예요', '10분 뒤 하품을 해요', '곧 배가 고파져요', '길고양이가 좋아해요', '간식을 나눠 받아요', '곧 칭찬을 들어요', '지금 저장하세요', '오늘 잠이 잘 와요'],
  story: ['잠꾸러기 용', '비밀 많은 빵집 주인', '달에서 온 우체부', '세계 최강 고구마', '용을 키우는 요리사', '투명해진 마법사', '천 년을 잔 거북이', '사라진 열쇠의 주인'],
  starlight: ['아하!', '이해했어요!', '머리가 반짝!', '알 것 같아요!', '별이 쏟아져요!'], quake: ['으랏차!', '힘이 솟아요!', '한 세트 더!', '영차!', '우와아!'],
  shield: ['든든해요!', '아무도 못 뚫어요!', '안전 확인!'], like: ['좋아요 +999', '인기 폭발!', '구독자가 늘었어요!'],
  cheer: ['오늘도 잘하고 있어요', '천천히 해도 괜찮아요', '와 줘서 고마워요', '여기까지 온 게 대단해요', '당신의 질문이 좋아요', '틀려도 괜찮아요', '오늘 웃음이 멋져요', '같이 있어서 든든해요'],
  waltz: ['좋아요!', '기꺼이요!', '하나, 둘, 셋!'], wish: ['이루어져라!', '소원 접수!', '별이 내려왔어요!'], nose: ['어라?', '빙글!', '제 코가 빨개요?'],
  secret: ['헉, 정말요?', '에이, 설마요!', '그게 사실이에요?', '아무한테도 말 안 할게요!'],
  alibi: ['저 아니에요!', '전 자고 있었어요!', '고양이가 그랬어요!', '과자만 먹었어요!', '저는 지나가던 길인데요?', '증거 있어요?'],
};
/** seed는 마을 서버가 스킬을 쓸 때마다 보내는 수라서 모두의 화면에 같은 말이 나온다 */
export function sayOf(kind: SkillKind, pid: string, name: string, seed: number): string | undefined {
  if (kind === 'shop') return `${[...name].slice(0, 8).join('')}네 가게`;
  if (kind === 'portrait') return `${[...name].slice(0, 8).join('')}의 초상화`;
  const list = SAYS[kind];
  return list?.[([...pid].reduce((a, c) => a + c.charCodeAt(0), 0) + seed) % list.length];
}

/** 스킬을 쓴 사람도 같이 쓰는 것. 나머지는 걸린 사람에게만 보인다 */
export const wearsFx = (kind: SkillKind, from: boolean) => !!EYES_OF[kind] && (!from || kind === 'solve');
/** 왕의 말을 따라 하는 말풍선. 그 사람이 직접 한 말이 아니라는 표시로 왕관을 붙인다 */
export const echoOf = (text: string) => `👑 ${text.length > 40 ? `${text.slice(0, 40)}…` : text}`;

interface Spot { pid: string; x: number; y: number }
export const nearOf = <T extends Spot>(me: Spot, all: readonly T[], reach: number, max = NEAR_MAX): T[] =>
  all.filter((p) => p.pid !== me.pid && Math.hypot(p.x - me.x, p.y - me.y) <= reach)
    .sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, max);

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
