// 희귀 캐릭터의 스킬(GAME-333, 2026-12-30 사용자 「희귀캐릭터도 스킬 주되, 가장 가까운 한사람한테만 영향 미치게」): one이 붙은 것. 누구에게 걸리는지는 마을 서버가 정한다
// 전설 캐릭터 전용 스킬(GAME-326, 2026-12-30 사용자 「전설 캐릭터에만 전용 스킬을 줄까?」, 질문지 「학생이 가진 6명 + 도화, 설화」).
// 보이는 재미만 준다: 발자국 · 점수 · 속도에는 아무 이득이 없다. 기다림 없이 다시 쓴다. 캐릭터 번호와 겹침을 막는 1초는 chat-server/space.mjs의 SKILL_CHARS · SKILL_REST와 같다(tests/skills.test.mjs)
export type SkillKind = 'solve' | 'stars' | 'soldout' | 'royal' | 'roses' | 'spotlight' | 'blade' | 'charm'
  | 'frog' | 'fire' | 'fortune' | 'film' | 'story' | 'wave' | 'alibi' | 'sepia' | 'shop' | 'float' | 'halo' | 'aurora' | 'bow' | 'starlight' | 'quake'
  | 'shield' | 'praise' | 'like' | 'cheer' | 'reboot' | 'waltz' | 'wish' | 'nose' | 'secret' | 'portrait'
  | 'idea' | 'sprite' | 'bless' | 'gold' | 'blossom' | 'levelup' | 'welcome' | 'award' | 'hero' | 'ribbon' | 'poem' | 'trip' | 'propeller' | 'beat' | 'puzzle' | 'wormhole' | 'lunch' | 'analyze' | 'spin' | 'constellation' | 'inspect' | 'ledger' | 'treasure' | 'ink' | 'melody';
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
/** 나머지 희귀 스물다섯 명(GAME-334). 전용 동작 그림 50장이 다 되면 SKILLS에 합치고 마을 서버의 목록과 SKILL_POSES에도 넣는다. 그때까지는 버튼이 보이지 않는다 */
export const SKILLS_NEXT: Readonly<Record<number, Skill>> = {
  41: { kind: 'idea', icon: '💡', name: '아하! 주문', how: '가장 가까운 한 사람의 머리에 전구가 켜져요', ms: 4500, near: 200, max: 1, one: true, delay: 700 },
  42: { kind: 'sprite', icon: '🧚', name: '꼬마 정령', how: '꼬마 정령이 가장 가까운 한 사람의 둘레를 돌아요', ms: 6500, near: 200, max: 1, one: true, delay: 700 },
  43: { kind: 'bless', icon: '☀️', name: '축복의 빛', how: '하늘에서 빛이 내려와 가장 가까운 한 사람을 비춰요', ms: 5500, near: 200, max: 1, one: true, delay: 700 },
  44: { kind: 'gold', icon: '⚗️', name: '황금 연금술', how: '가장 가까운 한 사람이 잠깐 황금빛이 돼요', ms: 5500, near: 200, max: 1, one: true, delay: 700 },
  45: { kind: 'blossom', icon: '🌸', name: '꽃잎 소용돌이', how: '꽃잎이 가장 가까운 한 사람을 감싸고 함께 돌아요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  57: { kind: 'levelup', icon: '🎮', name: '레벨 업!', how: '가장 가까운 한 사람에게 레벨 업 글자가 떠요', ms: 4500, near: 200, max: 1, one: true, delay: 700 },
  58: { kind: 'welcome', icon: '🎊', name: '환영합니다', how: '가장 가까운 한 사람에게 환영 현수막과 폭죽을 터뜨려요', ms: 5500, near: 200, max: 1, one: true, delay: 700 },
  59: { kind: 'award', icon: '🏆', name: '오늘의 대상', how: '가장 가까운 한 사람에게 대상 트로피를 줘요', ms: 5500, near: 200, max: 1, one: true, delay: 700 },
  60: { kind: 'hero', icon: '🦸', name: '영웅 착지', how: '가장 가까운 한 사람이 높이 뛰어올라 멋지게 착지해요', ms: 4200, near: 200, max: 1, one: true, delay: 700 },
  61: { kind: 'ribbon', icon: '🎀', name: '리본 재단', how: '가장 가까운 한 사람을 리본으로 감싸고 나비넥타이를 매 줘요', ms: 5500, near: 200, max: 1, one: true, delay: 700 },
  73: { kind: 'poem', icon: '📜', name: '시 한 줄', how: '가장 가까운 한 사람에게 시 한 줄을 적어 줘요', ms: 7000, near: 200, max: 1, one: true, delay: 700 },
  74: { kind: 'trip', icon: '✈️', name: '오늘의 여행지', how: '종이비행기가 가장 가까운 한 사람의 여행지를 뽑아 줘요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
  75: { kind: 'propeller', icon: '🚁', name: '프로펠러 모자', how: '가장 가까운 한 사람이 프로펠러 모자를 쓰고 떠올라요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
  76: { kind: 'beat', icon: '🎶', name: '박자 발판', how: '가장 가까운 한 사람이 빛나는 발판에서 춤을 춰요', ms: 7000, near: 200, max: 1, one: true, delay: 700 },
  77: { kind: 'puzzle', icon: '🧩', name: '마지막 조각', how: '퍼즐 조각이 모여 가장 가까운 한 사람에게 하트가 돼요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  89: { kind: 'wormhole', icon: '🌀', name: '웜홀 여행', how: '가장 가까운 한 사람이 웜홀에 쏙 들어갔다가 다시 나와요', ms: 4600, near: 200, max: 1, one: true, delay: 700 },
  90: { kind: 'lunch', icon: '🍱', name: '별 도시락', how: '가장 가까운 한 사람에게 별 도시락을 차려 줘요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  91: { kind: 'analyze', icon: '📊', name: 'AI 분석', how: '가장 가까운 한 사람의 좋은 점을 분석해 줘요', ms: 6500, near: 200, max: 1, one: true, delay: 700 },
  92: { kind: 'spin', icon: '🪐', name: '무중력 턴', how: '가장 가까운 한 사람이 떠올라 천천히 한 바퀴 돌아요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
  93: { kind: 'constellation', icon: '✨', name: '나만의 별자리', how: '가장 가까운 한 사람의 이름으로 별자리를 그려요', ms: 6500, near: 200, max: 1, one: true, delay: 700 },
  110: { kind: 'inspect', icon: '🐴', name: '암행어사 출두', how: '마패를 내밀면 가장 가까운 한 사람이 깜짝 놀라요', ms: 4800, near: 200, max: 1, one: true, delay: 700 },
  111: { kind: 'ledger', icon: '📖', name: '저승 명부', how: '명부를 펼쳐 가장 가까운 한 사람의 긴 수명을 알려 줘요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
  112: { kind: 'treasure', icon: '🪙', name: '금 나와라 뚝딱', how: '도깨비방망이로 가장 가까운 한 사람에게 금은보화를 쏟아요', ms: 5000, near: 200, max: 1, one: true, delay: 700 },
  113: { kind: 'ink', icon: '🖌️', name: '먹그림 꽃밭', how: '가장 가까운 한 사람 둘레에 먹그림 꽃과 나비를 그려요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
  114: { kind: 'melody', icon: '🎼', name: '거문고 가락', how: '거문고 가락이 물결이 되어 가장 가까운 한 사람을 감싸요', ms: 6000, near: 200, max: 1, one: true, delay: 700 },
};
/** 스킬 동작 그림(네 장면)이 보이는 시간. 효과가 더 길어도 동작이 끝나면 바로 걸을 수 있다 */
export const CAST_MS = 1700;
export const SKILL_REST = 1_000;
/** 도화는 누르지 않아도 이만큼 다가가면 상대의 눈이 하트가 된다. 같은 사람에게는 1분에 한 번 */
export const CHARM_NEAR = 170, CHARM_AGAIN = 60_000, CHARM_MS = 3500;
/** 가까운 사람에게 거는 효과는 여덟 명까지(휴대폰이 느려지지 않게) */
export const NEAR_MAX = 8;
/** 눈에 씌우는 꾸미기 글자(lib/space/decoList.ts encodeDeco 모양). 얼굴 꾸미기와 같은 길로 그려 눈 자리를 따라간다 */
export const EYES_OF: Partial<Record<SkillKind, string>> = { solve: 'sunglass:0:2:225:0', blade: 'fx-x:-50:0:80:0,fx-x:50:0:80:0', roses: 'hat-flower:0:-150:240:0', charm: 'heart:-50:0:74:0,heart:50:0:74:0', frog: 'hat-frog:0:-140:240:0', fire: 'fx-soot:0:26:190:0,fx-burnt:0:-150:225:0', sepia: 'monocle:55:18:110:0,stache-curl:0:34:100:0', nose: 'nose-clown:0:20:60:0', ribbon: 'hat-bow:0:104:130:0', propeller: 'fx-propeller:0:-150:210:0' };
/** 걸린 사람의 몸에 씌우는 효과(색, 움직임). SpaceRoom.module.css의 data-fx */
export const BODY_FX: readonly SkillKind[] = ['spotlight', 'frog', 'fire', 'film', 'wave', 'sepia', 'float', 'aurora', 'bow', 'quake', 'reboot', 'waltz', 'wish', 'nose', 'secret', 'portrait', 'gold', 'bless', 'beat'];
/** 쓴 사람 머리 위 팻말과 둘레에 떠오르는 것 */
export const SIGNS: Partial<Record<SkillKind, readonly [text: string, emit: string]>> = {
  frog: ['개구리가 되어라!', '✨'], fortune: ['오늘의 예언', '🔮'], film: ['레디, 액션!', '🎬'], story: ['옛날 옛적에', '📖'], wave: ['다 같이!', '👏'],
  alibi: ['범인은 이 안에 있다!', '👣'], sepia: ['그때 그 시절', '🏮'], shop: ['가게 열어요!', '🎊'], float: ['중력 끄기!', '🚀'], halo: ['우리 친구해요', '🕊️'], bow: ['세자 저하 납시오!', '🏮'],
  shield: ['방화벽 켜기!', '🔒'], praise: ['참 잘했어요!', '💮'], like: ['좋아요 꾹!', '👍'], cheer: ['한마디 적었어요', '✏️'], reboot: ['재부팅!', '⚡'],
  waltz: ['한 곡 추실까요?', '🎵'], wish: ['소원을 빌어요', '⭐'], nose: ['짠!', '🎈'], secret: ['쉿!', '🤫'], portrait: ['잠깐, 그대로!', '🎨'],
  idea: ['유레카!', '✨'],
  sprite: ['나와라, 정령!', '🍃'],
  bless: ['빛이 함께하기를', '☀️'],
  gold: ['황금으로!', '⚗️'],
  blossom: ['꽃바람!', '🌸'],
  levelup: ['경험치 받아요!', '🕹️'],
  welcome: ['환영합니다!', '🎉'],
  award: ['수상자는 바로!', '🥁'],
  hero: ['레디, 점프!', '💨'],
  ribbon: ['잠깐, 리본!', '🎀'],
  poem: ['시가 떠올랐어요', '🍂'],
  trip: ['여행 떠나요!', '🧳'],
  propeller: ['발명품 시험!', '🔧'],
  beat: ['원, 투!', '🎵'],
  puzzle: ['마지막 조각!', '🧩'],
  wormhole: ['웜홀 열기!', '🌀'],
  lunch: ['식사 왔어요!', '⭐'],
  analyze: ['분석 시작', '🔎'],
  spin: ['중력 살짝 끄기', '🪐'],
  constellation: ['별을 이어요', '⭐'],
  inspect: ['암행어사 출두요!', '🐴'],
  ledger: ['명부를 보자', '🕯️'],
  treasure: ['금 나와라 뚝딱!', '🪙'],
  ink: ['한 폭 그려요', '🖌️'],
  melody: ['둥기둥', '🎵'],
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
  idea: ['알겠다!', '아하, 그거구나!', '답이 보여요!'], sprite: ['안녕, 정령아!', '간지러워요!', '반짝이 친구다!'], bless: ['힘이 나요!', '따뜻해요!', '오늘은 잘될 것 같아요!'], gold: ['번쩍번쩍!', '제가 금이에요?', '눈부시죠?'],
  blossom: ['향기 좋다!', '봄이 왔어요!', '빙그르르!'], hero: ['착지 성공!', '내가 구하러 왔다!', '무릎이 찌릿!'], ribbon: ['선물 포장 완료!', '저 어때요?', '무대에 서도 되겠죠?'],
  poem: ['오늘의 너는 잘 마른 햇볕 같다', '틀린 줄 끝에도 다음 줄이 있다', '천천히 걷는 발에 꽃이 묻는다', '모른다는 말은 문을 여는 소리', '너의 하루에 쉼표 하나를 둔다', '밤이 길면 별을 셀 시간도 길다'],
  trip: ['제주 바다', '파리 빵집 골목', '아이슬란드 오로라', '경주 달밤 산책', '하와이 파도 위', '달 뒷면 1박 2일', '우리 집 이불 속', '몽골 별밤'],
  propeller: ['떴다!', '저 날아요!', '내리는 법은요?'], beat: ['박자 좋다!', '원, 투, 쓰리!', '발이 멈추질 않아요!'], puzzle: ['딱 맞았다!', '마지막 한 조각!', '제가 그 조각이었네요!'], wormhole: ['다녀왔습니다!', '방금 우주 봤어요!', '여기가 어디죠?'], lunch: ['맛있다!', '별맛이에요!', '한 그릇 더!'],
  analyze: ['다정함 99%', '끈기 상위 1%', '웃음 전염력 매우 높음', '아이디어 저장 공간 무제한', '친구 만들기 능력 최대', '오늘 컨디션 반짝임', '성장 속도 측정 불가', '숨은 재능 3개 발견'],
  spin: ['세상이 돌아요!', '우아하죠?', '둥실!'], inspect: ['깜짝이야!', '저는 착하게 살았어요!', '어사님, 반가워요!'], ledger: ['백 살까지 사시오', '명부에 없으니 돌아가시오', '앞으로 좋은 일이 백 가지', '걱정이 없는 팔자로다', '웃을 날이 삼만 일'],
  treasure: ['부자 됐다!', '금이다, 금!', '도깨비님 최고!'], ink: ['그림 속에 들어왔어요!', '나비다!', '묵향이 나요!'], melody: ['가락 좋다!', '얼쑤!', '마음이 잔잔해져요'],
  alibi: ['저 아니에요!', '전 자고 있었어요!', '고양이가 그랬어요!', '과자만 먹었어요!', '저는 지나가던 길인데요?', '증거 있어요?'],
};
/** seed는 마을 서버가 스킬을 쓸 때마다 보내는 수라서 모두의 화면에 같은 말이 나온다 */
export function sayOf(kind: SkillKind, pid: string, name: string, seed: number): string | undefined {
  if (kind === 'shop') return `${[...name].slice(0, 8).join('')}네 가게`;
  if (kind === 'portrait') return `${[...name].slice(0, 8).join('')}의 초상화`;
  if (kind === 'welcome' || kind === 'award' || kind === 'constellation') return [...name].slice(0, 8).join('');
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
