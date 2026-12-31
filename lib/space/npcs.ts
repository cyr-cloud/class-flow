// 마을 강아지 NPC와 처음 온 사람 안내 (GAME-37). 대사는 정해 둔 글이다.

import { CATS } from './cats.ts';

interface Spot { x: number; y: number }
export interface Npc extends Spot { id: string; name: string; breed: string; h: number; talk: string[]; idle: string[] }

export const NPCS: Npc[] = [
  { id: 'wood', name: '우드', breed: '시바', x: 2919, y: 2109, h: 96,
    talk: ['왔구나! 기다렸어! 여긴 같이 공부하는 마을이야.', '왼쪽 위 도서관엔 전자책과 녹화 강의가 있고, 왼쪽 아래는 라이브 강의실이야.', '쉬고 싶으면 아래쪽 연못에 가 봐. 식빵이 기다려.'],
    idle: ['왔구나! 기다렸어!', '오늘도 같이 공부하자!', '산책하면서 외우면 더 잘 외워져!'] },
  { id: 'pudding', name: '푸딩', breed: '푸들', x: 1234, y: 823, h: 96,
    talk: ['쉿, 여기선 조용히. 자리는 얼마든지 있어.', '책상 옆에서 스페이스나 「앉기」를 누르면 앉을 수 있어.', '한 쪽만 읽어도 오늘의 공부야.'],
    idle: ['쉿, 조용히~', '빈자리 많아. 천천히 골라.'] },
  { id: 'chageun', name: '차근', breed: '닥스훈트', x: 4629, y: 823, h: 92,
    talk: ['천천히 가도 괜찮아. 오늘은 25분만 해 볼까?', '다리는 짧아도 끝까지 가거든. 나처럼.', '집중을 마치면 잠깐 일어나서 걸어 봐.'],
    idle: ['천천히, 차근차근.', '25분만 해 볼까?'] },
  { id: 'latte', name: '라떼', breed: '골든 리트리버', x: 1350, y: 2739, h: 98,
    talk: ['머리 아플 땐 한숨 돌려. 따뜻한 거 한 잔 줄까?', '막히는 문제는 잠깐 두고 와도 도망 안 가.', '카페 자리에서도 집중할 수 있어.'],
    idle: ['따뜻한 거 한 잔 줄까?', '물도 꼭 마셔!'] },
  { id: 'bibi', name: '비비', breed: '몰키', x: 4616, y: 2841, h: 78,
    talk: ['네가 온 것만으로도 박수!', '다른 친구를 누르면 응원을 보낼 수 있어. 조용히 힘이 된대!', '틀려도 괜찮아. 나는 무조건 박수야.'],
    idle: ['짝짝짝!', '네가 온 것만으로도 박수!'] },
  { id: 'sikppang', name: '식빵', breed: '웰시코기', x: 2327, y: 2996, h: 92, // 맵 맨 아래(2690)는 배너에 가려지고, 문 옆(1900, 2470)은 중세 왕국 입구를 막아 왼쪽 연못 위 모서리로(2026-12-03 사용자 요청)
    talk: ['쉬는 것도 공부야. 나랑 물 구경하다 가.', '내 엉덩이가 식빵 같대. 칭찬 맞지?', '쉬었으면 다시 슬슬 가 볼까?'],
    idle: ['쉬는 것도 공부야.', '둥실둥실~'] },
];

/** 오피스 직원 강아지(GAME-73, 2026-12-02 사용자 요청 「사장님 부장님 그런 거, 마을처럼 여섯」). 마케팅 퀴즈를 낸다 */
export const OFFICE_NPCS: Npc[] = [
  { id: 'ceo', name: '백 사장님', breed: '진돗개, 사장', x: 2875, y: 1300, h: 106,
    talk: ['어서 와요! 우리 회사는 성과보다 성장을 봅니다. 허허.', '마케팅은 결국 사람 마음을 읽는 일이지.', '우리 회사 식구(오피스 컬렉션)랑 같이 오면 내가 좀 더 챙겨 주지. 비밀이야.'],
    idle: ['허허, 다들 열심이군.', '커피 한 잔 하겠나?'] },
  { id: 'head', name: '왕 부장님', breed: '불독, 부장', x: 1625, y: 1300, h: 103,
    talk: ['자네, 보고서는 두괄식으로!', '라떼는 말이야… 아, 커피 얘기야.', 'CTR이 뭔지는 알지? 퀴즈로 확인해 보자고.'],
    idle: ['보고서는 두괄식!', '라떼는 말이야~'] },
  { id: 'manager', name: '보 과장님', breed: '보더콜리, 과장', x: 5180, y: 1620, h: 107,
    talk: ['회의실 예약은 내가 해 뒀어!', '팀플은 구역 안에서 해. 같은 구역 사람끼리만 대화가 보여.', '일정은 앞당기고 퀄리티는 올리고! 할 수 있어!'],
    idle: ['회의 5분 전!', '다들 아젠다 봤지?'] },
  { id: 'assistant', name: '비 대리님', breed: '비숑, 대리', x: 330, y: 2200, h: 105,
    talk: ['엑셀 필터 단축키 알려 줄까요? Ctrl+Shift+L!', '책상 옆에서 스페이스를 누르면 앉을 수 있어요.', '퇴근 전에 저장 꼭 해요. 진짜로.'],
    idle: ['저장했어요?', '오늘도 칼퇴 가즈아'] },
  { id: 'senior', name: '슈 주임님', breed: '슈나우저, 주임', x: 4080, y: 1500, h: 103,
    talk: ['서류는 제가 다 정리해 둘게요.', '복합기 종이 걸리면 저를 불러 주세요.', 'GA4 보고서는 이벤트부터 보는 거예요.'],
    idle: ['서류 정리 중…', '복합기 또 걸렸네'] },
  { id: 'intern', name: '말 인턴', breed: '말티즈, 인턴', x: 420, y: 2980, h: 97,
    talk: ['안, 안녕하세요! 오늘 첫 출근한 인턴이에요!', '사원증 찍고 들어오셨죠? 저는 두 번 찍었어요…', '모르는 건 퀴즈로 같이 배워요!'],
    idle: ['열심히 하겠습니다!', '커피 심부름 다녀올게요!'] },
];
export const OFFICE_NPC_IDS = OFFICE_NPCS.map((n) => n.id);

/** 중세 왕국 고양이(GAME-81, 2026-12-03 사용자 「NPC는 중세 옷 입은 고양이」「퀴즈는 파이썬」). Python 퀴즈를 낸다(DB 0027) */
export const MEDIEVAL_NPCS: Npc[] = [
  { id: 'archmage', name: '별님 대마법사', breed: '페르시안, 대마법사', x: 2380, y: 1450, h: 104,
    talk: ['어서 오게, 젊은 마법사여. 이 왕국의 주문은 모두 Python이라네.', 'print 한 줄이 첫 주문이지. 오늘도 한 줄 외워 보겠나?', '중세 왕국 식구(중세 캐릭터)로 오면 정답 보상이 두 배라네. 허허.'],
    idle: ['주문은 들여쓰기가 생명이지.', '오늘의 주문을 외워 보게.'] },
  { id: 'scholar', name: '그레이 학자', breed: '브리티시 숏헤어, 학자', x: 1700, y: 1060, h: 100,
    talk: ['자료형부터 차근차근! int, str, list…', '도서관 책상 옆에서 스페이스를 누르면 앉을 수 있다네.', '모르는 건 부끄러운 게 아니야. 퀴즈로 확인하면 돼.'],
    idle: ['type()으로 확인해 보게.', '흠, 이 책 재밌군.'] },
  { id: 'knight', name: '치즈 기사', breed: '치즈 태비, 기사', x: 3560, y: 1030, h: 102,
    talk: ['훈련장에 온 걸 환영한다! 반복문은 기사의 기본기다!', 'for 문으로 백 번 휘두르면 실력이 는다!', '지치면 통나무 벤치에서 쉬어 가라.'],
    idle: ['하나, 둘! for i in range!', '기본기가 제일 중요하다!'] },
  { id: 'alchemist', name: '까망 연금술사', breed: '검은 고양이, 연금술사', x: 4150, y: 1800, h: 98,
    talk: ['함수는 물약 레시피 같은 거야. 재료를 넣으면 결과가 나오지.', 'return을 빼먹으면 None이 나온다고! 조심해.', '주점 탁자에서 쉬면서 레시피를 떠올려 봐.'],
    idle: ['보글보글…', 'def 물약(재료):'] },
  { id: 'librarian', name: '삼색 사서', breed: '삼색 고양이, 사서', x: 420, y: 1000, h: 100,
    talk: ['쉿, 도서관에서는 조용히 부탁해요.', '딕셔너리는 책 목록 같아요. 이름으로 찾아요.', '오늘 읽은 한 쪽이 내일의 실력이에요.'],
    idle: ['쉿~', '책은 제자리에!'] },
  { id: 'apprentice', name: '솜이 견습생', breed: '아기 흰 고양이, 견습 마법사', x: 2420, y: 2900, h: 92,
    talk: ['저, 저도 아직 배우는 중이에요! 같이 퀴즈 풀어요!', '에러가 나도 괜찮대요. 빨간 글씨를 잘 읽으면 된대요!', '왕좌는 성 앞에 있어요. 앉아 보세요!'],
    idle: ['에러 무섭지 않아요!', '얍! 주문 연습!'] },
];
export const MEDIEVAL_NPC_IDS = MEDIEVAL_NPCS.map((n) => n.id);
/** 판타지 모험대 숲 동물(2026-12-06 사용자 「여우·부엉이·토끼 숲 동물」). 퀴즈는 AI 에이전트·프롬프트(주문 = 프롬프트, 소환수 = 에이전트, 마법 도구 = 툴) */
export const FANTASY_NPCS: Npc[] = [
  { id: 'owlmaster', name: '부엉 본부장', breed: '수리부엉이, 본부장', x: 3330, y: 1760, h: 104,
    talk: ['어서 오게, 모험가. 이 숲에서는 주문(프롬프트)을 또렷하게 외는 자가 이긴다네.', '의뢰판에 오늘의 의뢰가 세 장 붙어 있다네. 모두 끝내면 보상이 더 있지.', '판타지 모험대 식구로 오면 정답 보상이 두 배라네. 후후.'],
    idle: ['의뢰는 확인했나?', '주문은 짧고 분명하게.'] },
  { id: 'owlclerk', name: '꼬마 서기 부우', breed: '아기 부엉이, 본부 서기', x: 3840, y: 1640, h: 92,
    talk: ['의, 의뢰 접수는 저한테 하시면 돼요!', '역할을 정해 주면 소환수(에이전트)가 훨씬 말을 잘 들어요!', '보상은 의뢰판에서 직접 「보상 받기」를 눌러야 받아요.'],
    idle: ['서류 정리 중…', '부우!'] },
  { id: 'foxmerchant', name: '여우 상인 루루', breed: '붉은여우, 상인', x: 3300, y: 2900, h: 100,
    talk: ['어서 와~ 좋은 물건은 좋은 질문에서 나온다구.', '예시를 하나 보여 주면 원하는 모양으로 딱 맞춰 준다니까?', '버섯 의자에 앉아 쉬다 가. 공짜야~'],
    idle: ['물약 하나 어때?', '흥정은 환영이야~'] },
  { id: 'foxmage', name: '사막여우 마법사 미르', breed: '사막여우, 마법사', x: 1820, y: 1300, h: 98,
    talk: ['주문 끝에 「단계별로 생각해」를 붙이면 마법이 차분해져.', '마법 도구(툴)는 소환수가 직접 쓰게 할 수 있어. 설명서만 잘 써 주면 돼.', '별의 탑 책상은 조용히 공부하는 자리야.'],
    idle: ['주문을 다듬는 중…', '책이 떠다니지?'] },
  { id: 'rabbitscout', name: '토끼 정찰병 콩이', breed: '갈색 토끼, 정찰병', x: 1150, y: 3000, h: 96,
    talk: ['동굴 안은 아직 탐사 중이야! 다음 모험 때 같이 들어가자!', '긴 지도(문서)를 줄 때는 질문을 맨 끝에 붙이면 길을 덜 잃어.', '목표를 먼저 말해 줘. 그래야 지름길을 찾지!'],
    idle: ['동굴 냄새가 나…', '지도 어디 뒀지?'] },
  { id: 'rabbithealer', name: '토끼 치유사 모모', breed: '흰 토끼, 치유사', x: 3250, y: 900, h: 94,
    talk: ['정령의 샘에 온 걸 환영해요. 잠깐 쉬어 가요.', '틀린 답이 나오면 탓하지 말고, 무엇이 부족했는지 다시 적어 주세요.', '같은 주문도 매번 조금씩 다르게 답할 수 있어요. 그래서 확인이 중요해요.'],
    idle: ['샘물이 맑아요.', '천천히 숨 쉬어요.'] },
];
export const FANTASY_NPC_IDS = FANTASY_NPCS.map((n) => n.id);
/** 장소의 NPC들(마을 강아지 · 오피스 직원 강아지 · 중세 고양이) */
export const npcsOf = (where: string | undefined): Npc[] => (where?.startsWith('house:') || where === 'creator' || where === 'cosmos' ? [] : where === 'golmok' ? CATS : where === 'office' ? OFFICE_NPCS : where === 'medieval' ? MEDIEVAL_NPCS : where === 'fantasy' ? FANTASY_NPCS : NPCS);
export const ALL_NPCS = [...NPCS, ...OFFICE_NPCS, ...MEDIEVAL_NPCS, ...FANTASY_NPCS, ...CATS];
/** 골목 길고양이(GAME-277). 데이터 분석 퀴즈를 낸다(DB 202612240070) */
export const GOLMOK_NPC_IDS = CATS.map((n) => n.id);

export const GUIDE = 'wood';
/** 말을 걸 수 있는 거리 */
export const TALK_DISTANCE = 130;

export function nearNpc(p: Spot, far = TALK_DISTANCE, list: Npc[] = NPCS): Npc | null {
  let best: Npc | null = null;
  for (const n of list) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < far) { best = n; far = d; }
  }
  return best;
}

export const STEPS = ['walk', 'talk', 'focus', 'react', 'avatar'] as const;
export type Step = (typeof STEPS)[number];
export const isStep = (v: unknown): v is Step | 'skip' => v === 'skip' || STEPS.includes(v as Step);

export const QUESTS: Record<Step, { title: string; hint: string; say: string }> = {
  walk: { title: '마을을 걸어 보기', hint: '방향키와 조이스틱을 쓰거나 가고 싶은 곳을 눌러 걸어요', say: '먼저 이리저리 걸어 볼래? 방향키나 조이스틱을 쓰거나, 가고 싶은 곳을 눌러 봐!' },
  talk: { title: '우드에게 말 걸기', hint: '광장의 우드 옆에서 E를 누르거나 우드를 눌러요', say: '나를 찾았구나! 앞으로 할 일을 하나씩 알려 줄게.' },
  focus: { title: '앉아서 집중하기', hint: '벤치나 책상 옆에서 「앉기」를 누르고 「집중하기」를 눌러요', say: '이제 벤치나 책상 옆에서 스페이스나 「앉기」를 눌러 봐. 그냥 쉬어도 되고, 「집중하기」를 누르면 25분 같이 집중할 수 있어!' },
  react: { title: '감정 표현 보내기', hint: '아래 👏 ❤️ 😂 👍 🔥 중 하나를 눌러요', say: '말하지 않아도 마음은 보낼 수 있어. 아래 표정 중 하나를 눌러 봐!' },
  avatar: { title: '내 모습 바꿔 보기', hint: '아래 「내 모습」에서 캐릭터와 닉네임을 바꿔요', say: '마지막이야! 아래 「내 모습」을 누르면 마을 안에서 캐릭터와 닉네임을 바꿀 수 있어.' },
};

/** 다음에 할 일. 모두 했거나 건너뛰었으면 null */
export const nextStep = (done: readonly string[]): Step | null => (done.includes('skip') ? null : (STEPS.find((s) => !done.includes(s)) ?? null));
